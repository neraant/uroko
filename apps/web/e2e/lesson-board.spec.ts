import { randomUUID } from "node:crypto";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { canvas, draw, expectShapes } from "./board-helpers";
import { changeLanguage, createUser, signIn, withDatabase } from "./helpers";

const MINUTE_MS = 60_000;

test.use({
  contextOptions: { reducedMotion: "reduce" },
  launchOptions: {
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  },
});

const getBoards = (page: Page, name = "Whiteboards") => page.getByRole("region", { name, exact: true });
const getBoard = (page: Page, name: string) => getBoards(page).getByRole("listitem").filter({ hasText: name });
const boardStatus = (page: Page) => page.getByRole("status").filter({ hasText: /^(Saved|View only)$/ });
const dialog = (page: Page) => page.getByRole("dialog");

async function openLesson(browser: Browser, status: "scheduled" | "completed" = "scheduled") {
  const tutor = await createUser("tutor", "Anna Petrova");
  const student = await createUser("student", "Mia Novak");
  const [studentId, lessonId] = [randomUUID(), randomUUID()];
  const startsAt = new Date(Date.now() + (status === "scheduled" ? 5 : -120) * MINUTE_MS);
  await withDatabase(async (db) => {
    await db
      .insert(studentTable)
      .values({ id: studentId, tutorId: tutor.id, userId: student.id, name: "Mia Novak", currency: "EUR" });
    await db.insert(lessonTable).values({
      id: lessonId,
      tutorId: tutor.id,
      studentId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 60 * MINUTE_MS),
      format: "uroko",
      status,
    });
    await db.insert(lessonParticipantTable).values({ lessonId, studentId, price: 0, currency: "EUR" });
  });

  async function openAs(email: string): Promise<Page> {
    const context = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
    const page = await context.newPage();
    await signIn(page, email);
    await expect(page).toHaveURL("/dashboard");
    return page;
  }
  const [tutorPage, studentPage] = await Promise.all([openAs(tutor.email), openAs(student.email)]);
  return { tutorPage, studentPage, lessonId, lessonUrl: `/lessons/${lessonId}` };
}

async function createBoard(page: Page, data: { name: string; lessonId?: string }): Promise<string> {
  const response = await page.request.post("/api/v1/boards", { data });
  expect(response.status()).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

async function addBoard(page: Page, source: string): Promise<void> {
  await getBoards(page).getByRole("button", { name: "Add a whiteboard" }).click();
  await page.getByRole("menuitem", { name: source }).click();
}

test("a tutor prepares whiteboards, opens one to the student and decides who draws", async ({ browser }, testInfo) => {
  test.setTimeout(120_000);
  const { tutorPage, studentPage, lessonUrl } = await openLesson(browser);
  const preparedId = await createBoard(tutorPage, { name: "Fractions" });
  await tutorPage.request.post(`/api/v1/boards/${preparedId}/copies`, {
    data: { name: "Lesson template", kind: "template" },
  });
  await Promise.all([tutorPage.goto(lessonUrl), studentPage.goto(lessonUrl)]);
  await expect(getBoards(tutorPage).getByText("Students will not see it until")).toBeVisible();
  await expect(getBoards(studentPage).getByText("the tutor opens for you")).toBeVisible();

  await addBoard(tutorPage, "From my whiteboards");
  await tutorPage.route("**/api/rpc/board/attach", (route) => route.fulfill({ status: 500, json: {} }));
  await dialog(tutorPage).getByRole("button", { name: "Fractions" }).click();
  await expect(dialog(tutorPage).getByRole("alert")).toBeVisible();
  await tutorPage.unroute("**/api/rpc/board/attach");
  await dialog(tutorPage).getByRole("button", { name: "Fractions" }).click();
  await expect(dialog(tutorPage)).toBeHidden();
  await addBoard(tutorPage, "From a template");
  await dialog(tutorPage).getByRole("button", { name: "Lesson template" }).click();
  await expect(dialog(tutorPage)).toBeHidden();
  await addBoard(tutorPage, "New whiteboard");
  await dialog(tutorPage).getByLabel("Name").fill("Spare");
  await tutorPage.keyboard.press("Enter");
  await expect(getBoards(tutorPage).getByRole("listitem")).toHaveCount(3);
  await addBoard(tutorPage, "From my whiteboards");
  await expect(dialog(tutorPage).getByRole("button", { name: "Fractions Already added" })).toBeDisabled();
  await tutorPage.screenshot({ path: testInfo.outputPath("picker.png") });
  await tutorPage.keyboard.press("Escape");

  await studentPage.reload();
  await expect(getBoards(studentPage).getByText("the tutor opens for you")).toBeVisible();
  await getBoard(tutorPage, "Fractions").getByRole("switch", { name: "Open to students" }).click();
  await expect(getBoards(studentPage).getByRole("link", { name: "Fractions" })).toBeVisible();
  await expect(getBoards(studentPage).getByRole("listitem")).toHaveCount(1);
  await tutorPage.screenshot({ path: testInfo.outputPath("lesson-tutor.png"), fullPage: true });

  await getBoards(studentPage).getByRole("link", { name: "Fractions" }).click();
  await getBoards(tutorPage).getByRole("link", { name: "Fractions" }).click();
  await expect(canvas(tutorPage)).toBeVisible({ timeout: 30_000 });
  await expect(canvas(studentPage)).toBeVisible({ timeout: 30_000 });
  await draw(studentPage, "Rectangle", [300, 150], [400, 250]);
  await expectShapes(tutorPage, ["rectangle"]);

  await tutorPage.getByRole("button", { name: "Who can draw" }).click();
  const everyone = dialog(tutorPage).getByRole("switch", { name: "All students can draw" });
  const mia = dialog(tutorPage).getByRole("switch", { name: "Mia Novak" });
  await mia.click();
  await expect(boardStatus(studentPage)).toHaveText("View only");
  await expect(studentPage.getByTitle(/^Rectangle/)).toBeHidden();
  await studentPage.screenshot({ path: testInfo.outputPath("view-only.png") });
  await expect(everyone).toBeChecked();
  await everyone.click();
  await expect(everyone).not.toBeChecked();
  await expect(mia).not.toBeChecked();
  await mia.click();
  await expect(boardStatus(studentPage)).toHaveText("Saved");
  await tutorPage.screenshot({ path: testInfo.outputPath("who-can-draw.png") });
  await tutorPage.keyboard.press("Escape");
  await draw(studentPage, "Ellipse", [450, 150], [550, 250]);
  await expectShapes(tutorPage, ["ellipse", "rectangle"]);

  await tutorPage.goto(lessonUrl);
  await getBoards(tutorPage).getByRole("button", { name: "Remove Fractions from the lesson" }).click();
  await expect(getBoards(tutorPage).getByRole("listitem")).toHaveCount(2);
  await expect(studentPage.getByText("This whiteboard does not exist or is closed to you")).toBeVisible();

  await tutorPage.goto("/boards");
  await expect(tutorPage.getByRole("link", { name: "Fractions" })).toBeVisible();
  await tutorPage.getByRole("button", { name: "Actions for Spare" }).click();
  await tutorPage.getByRole("menuitem", { name: "Delete" }).click();
  await expect(tutorPage.getByRole("alertdialog").getByText("It will disappear from 1 lesson.")).toBeVisible();
  await tutorPage.screenshot({ path: testInfo.outputPath("delete-used.png") });
  await tutorPage.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await tutorPage.goto(lessonUrl);
  await expect(getBoards(tutorPage).getByRole("listitem")).toHaveCount(1);
});

test("after the lesson the student only looks until the tutor allows drawing", async ({ browser }, testInfo) => {
  test.setTimeout(90_000);
  const { tutorPage, studentPage, lessonId, lessonUrl } = await openLesson(browser, "completed");
  const id = await createBoard(tutorPage, { name: "Fractions", lessonId });
  await tutorPage.request.patch(`/api/v1/lessons/${lessonId}/boards/${id}`, { data: { isOpenToStudents: true } });

  await studentPage.goto(lessonUrl);
  await getBoards(studentPage).getByRole("link", { name: "Fractions" }).click();
  await expect(canvas(studentPage)).toBeVisible({ timeout: 30_000 });
  await expect(boardStatus(studentPage)).toHaveText("View only");
  await expect(studentPage.getByTitle(/^Rectangle/)).toBeHidden();

  await tutorPage.goto(lessonUrl);
  const drawAfter = getBoards(tutorPage).getByRole("switch", { name: "Students can draw after the lesson" });
  await drawAfter.focus();
  await tutorPage.keyboard.press("Space");
  await expect(drawAfter).toBeChecked();
  await tutorPage.screenshot({ path: testInfo.outputPath("after-lesson.png"), fullPage: true });
  await expect(boardStatus(studentPage)).toHaveText("Saved");
  await draw(studentPage, "Rectangle", [300, 150], [400, 250]);
  await studentPage.waitForResponse(/board\/save/);
  await studentPage.reload();
  await expect(canvas(studentPage)).toBeVisible({ timeout: 30_000 });
  await expectShapes(studentPage, ["rectangle"]);

  await tutorPage.request.put(`/api/v1/boards/${id}/drawing`, { data: { isEnabled: false } });
  await expect(boardStatus(studentPage)).toHaveText("View only");
  await tutorPage.reload();
  await expect(getBoards(tutorPage).getByText("Drawing is turned off on this whiteboard")).toBeVisible();
});

test("a whiteboard made during the call opens next to the video for both", async ({ browser }, testInfo) => {
  test.setTimeout(120_000);
  const { tutorPage, studentPage, lessonUrl } = await openLesson(browser);
  for (const page of [tutorPage, studentPage]) {
    await page.goto(`${lessonUrl}/call`);
    await page.getByRole("button", { name: "Join the call" }).click();
    await page.getByRole("button", { name: "Whiteboards", exact: true }).click();
  }
  await expect(getBoards(studentPage).getByText("the tutor opens for you")).toBeVisible();

  await addBoard(tutorPage, "New whiteboard");
  await dialog(tutorPage).getByLabel("Name").fill("Fractions");
  await tutorPage.keyboard.press("Enter");
  await getBoards(tutorPage).getByRole("button", { name: "Fractions", exact: true }).click();
  await expect(canvas(tutorPage)).toBeVisible({ timeout: 30_000 });
  await getBoards(tutorPage).getByRole("switch", { name: "Open to students" }).click();

  await getBoards(studentPage).getByRole("button", { name: "Fractions" }).click();
  await expect(canvas(studentPage)).toBeVisible({ timeout: 30_000 });
  for (const page of [tutorPage, studentPage]) {
    await getBoards(page).getByRole("button", { name: "Enlarge: Whiteboards" }).click();
  }
  await draw(studentPage, "Rectangle", [300, 150], [400, 250]);
  await expectShapes(tutorPage, ["rectangle"]);
  await tutorPage.screenshot({ path: testInfo.outputPath("call-tutor.png") });
  await studentPage.screenshot({ path: testInfo.outputPath("call-student.png") });

  const toggle = studentPage.getByRole("button", { name: "Whiteboards", exact: true });
  await toggle.click();
  await expect(canvas(studentPage)).toBeHidden();
  await draw(tutorPage, "Ellipse", [450, 150], [550, 250]);
  await toggle.click();
  await expectShapes(studentPage, ["ellipse", "rectangle"]);
  await draw(studentPage, "Diamond", [300, 270], [400, 350]);
  await expectShapes(tutorPage, ["diamond", "ellipse", "rectangle"]);

  await getBoards(tutorPage).getByRole("switch", { name: "Open to students" }).click();
  await expect(getBoards(studentPage).getByText("the tutor opens for you")).toBeVisible();
  await expect(canvas(studentPage)).toBeHidden();
  await getBoards(tutorPage).getByRole("switch", { name: "Open to students" }).click();
  await expect(canvas(studentPage)).toBeVisible({ timeout: 15_000 });
  await expect(studentPage.getByRole("button", { name: "Leave the call" })).toBeVisible();

  await tutorPage.goto(lessonUrl);
  await changeLanguage(tutorPage, "Anna Petrova", "ru");
  await tutorPage.setViewportSize({ width: 390, height: 844 });
  await tutorPage.screenshot({ path: testInfo.outputPath("lesson-phone-ru.png"), fullPage: true });
  await tutorPage.goto(`${lessonUrl}/call`);
  await tutorPage.getByRole("button", { name: "Войти в звонок" }).click();
  await tutorPage.getByRole("button", { name: "Доски", exact: true }).click();
  await getBoards(tutorPage, "Доски").getByRole("button", { name: "Fractions", exact: true }).click();
  await expect(canvas(tutorPage)).toBeVisible({ timeout: 30_000 });
  await expect(getBoards(tutorPage, "Доски").getByRole("button", { name: "Кто рисует" })).toBeInViewport({ ratio: 1 });
  await tutorPage.screenshot({ path: testInfo.outputPath("call-phone-ru.png") });
});
