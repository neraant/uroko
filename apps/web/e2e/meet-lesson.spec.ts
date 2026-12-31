import { randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { chatMemberTable, chatTable } from "@workspace/database/schema/chat.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { canvas, draw, expectShapes } from "./board-helpers";
import { CALL_LAUNCH_OPTIONS, createLesson, joinButton, openAs } from "./call-helpers";
import { sendFiles } from "./chat-helpers";
import { changeLanguage, createUser, withDatabase } from "./helpers";
import { PDF_FILE } from "./sample-files";

const LINK = "https://meet.google.com/abc-defg-hij";
const PHONE = { width: 390, height: 844 };

test.use({
  contextOptions: { reducedMotion: "reduce" },
  launchOptions: CALL_LAUNCH_OPTIONS,
});

async function createPair() {
  const [tutor, student] = await Promise.all([createUser("tutor", "Anna Petrova"), createUser("student", "Mia Novak")]);
  const studentId = randomUUID();
  await withDatabase((db) =>
    db
      .insert(studentTable)
      .values({ id: studentId, tutorId: tutor.id, userId: student.id, name: "Mia Novak", currency: "EUR" }),
  );
  return { tutor, student, studentId };
}

const createMeetLesson = (meetUrl: string | null) => createLesson({ place: { format: "meet", meetUrl } });

async function openTab(context: BrowserContext, open: () => Promise<void>): Promise<Page> {
  const [tab] = await Promise.all([context.waitForEvent("page"), open()]);
  return tab;
}

const stubMeet = (context: BrowserContext) =>
  context.route("https://meet.google.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<h1>Google Meet</h1>" }),
  );
const joinLink = (page: Page) => page.getByRole("link", { name: "Join in Google Meet" });
const panel = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

test("a tutor plans a lesson by a Meet link and everyone joins by it", async ({ browser }, testInfo) => {
  const { tutor, student } = await createPair();
  const [tutorContext, studentContext] = await Promise.all([browser.newContext(), browser.newContext()]);
  await Promise.all([stubMeet(tutorContext), stubMeet(studentContext)]);
  const [page, studentPage] = await Promise.all([tutorContext.newPage(), studentContext.newPage()]);

  await openAs(page, tutor.email, "/lessons/new");
  await page.getByRole("combobox", { name: "Student or group" }).click();
  await page.getByRole("option", { name: "Mia Novak" }).click();
  await page.getByLabel("Start", { exact: true }).fill("23:59");
  await page.getByLabel("Price").fill("20");
  await expect(page.getByLabel("Google Meet link")).toBeHidden();
  await page.getByRole("radio", { name: "Google Meet" }).click();
  await page.getByLabel("Google Meet link").fill("https://zoom.us/j/123");
  await page.getByRole("button", { name: "Create lesson" }).click();
  await expect(page.getByText("Paste a Google Meet link, like")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("form.png"), fullPage: true });
  await page.getByLabel("Google Meet link").fill(LINK);
  await page.getByRole("button", { name: "Create lesson" }).click();

  await expect(page.getByText("This lesson is held in Google Meet")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recordings" })).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath("lesson.png"), fullPage: true });
  const lessonUrl = new URL(page.url()).pathname;
  await expect(await openTab(tutorContext, () => joinLink(page).click())).toHaveURL(LINK);

  const workspace = await openTab(tutorContext, () =>
    page.getByRole("link", { name: "Open the board and chat" }).click(),
  );
  await expect(workspace).toHaveURL(`${lessonUrl}/call`);
  await expect(panel(workspace, "Whiteboards")).toBeVisible();
  await expect(panel(workspace, "Chat")).toBeVisible();
  await expect(workspace.getByRole("button", { name: /camera|microphone|record/i })).toHaveCount(0);
  await workspace.screenshot({ path: testInfo.outputPath("workspace.png") });
  await workspace.getByRole("button", { name: "Whiteboards", exact: true }).click();
  await workspace.getByRole("button", { name: "Chat", exact: true }).click();
  await expect(workspace.getByText("Choose what to open")).toBeVisible();

  await page.goto("/dashboard");
  await expect(joinLink(page)).toHaveAttribute("href", LINK);

  await openAs(studentPage, student.email, "/dashboard");
  await expect(await openTab(studentContext, () => joinLink(studentPage).click())).toHaveURL(LINK);
  await changeLanguage(studentPage, "Mia Novak", "ru");
  await studentPage.setViewportSize(PHONE);
  await studentPage.goto(lessonUrl);
  await expect(studentPage.getByRole("link", { name: "Войти в Google Meet" })).toBeVisible();
  await expect(studentPage.getByRole("button", { name: "Изменить ссылку" })).toBeHidden();
  await studentPage.screenshot({ path: testInfo.outputPath("student-phone-russian.png"), fullPage: true });
  await studentPage.goto(`${lessonUrl}/call`);
  await expect(studentPage.getByRole("link", { name: "Войти в Google Meet" })).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("workspace-phone-russian.png") });
});

test("a student sees the link as soon as the tutor adds it", async ({ browser }, testInfo) => {
  const { tutor, student, lessonUrl } = await createMeetLesson(null);
  const [page, studentPage] = await Promise.all([browser.newPage(), browser.newPage()]);
  await openAs(studentPage, student.email, lessonUrl);
  await expect(studentPage.getByText("The tutor hasn’t added the Google Meet link yet")).toBeVisible();
  await expect(joinLink(studentPage)).toBeHidden();

  await openAs(page, tutor.email, lessonUrl);
  await page.getByRole("button", { name: "Add a link" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Save the link" }).click();
  await expect(dialog.getByText("Paste a Google Meet link, like")).toBeVisible();
  await dialog.getByLabel("Google Meet link").fill(LINK);
  await page.screenshot({ path: testInfo.outputPath("add-link.png") });
  await dialog.getByRole("button", { name: "Save the link" }).click();

  await expect(dialog).toBeHidden();
  await expect(joinLink(page)).toHaveAttribute("href", LINK);
  await expect(joinLink(studentPage)).toHaveAttribute("href", LINK, { timeout: 10_000 });

  await page.getByRole("link", { name: "Change", exact: true }).click();
  await expect(page.getByLabel("Google Meet link")).toHaveValue(LINK);
  await page.getByRole("radio", { name: "In person" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("This lesson is held in person")).toBeVisible();
  await expect(joinLink(studentPage)).toBeHidden({ timeout: 10_000 });
});

test("a tutor switches to Google Meet when the call does not connect", async ({ browser }, testInfo) => {
  const { tutor, student, lessonUrl } = await createLesson();
  const [page, studentPage] = await Promise.all([browser.newPage(), browser.newPage()]);
  await openAs(studentPage, student.email, `${lessonUrl}/call`);
  await joinButton(studentPage).click();
  await expect(studentPage.getByRole("heading", { name: "Waiting for the tutor" })).toBeVisible();

  await studentPage.routeWebSocket(/:7880/, (socket) => void socket.close());
  await page.routeWebSocket(/:7880/, (socket) => void socket.close());
  await openAs(page, tutor.email, `${lessonUrl}/call`);
  await joinButton(page).click();
  await expect(page.getByRole("alert").filter({ hasText: "Video calls don’t work right now" })).toBeVisible();
  await expect(studentPage.getByRole("alert").filter({ hasText: "Video calls don’t work right now" })).toBeVisible();
  await expect(studentPage.getByRole("button", { name: "Switch to Google Meet" })).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath("call-failed.png") });

  await page.getByRole("button", { name: "Switch to Google Meet" }).click();
  await page.getByRole("dialog").getByLabel("Google Meet link").fill(LINK);
  await page.getByRole("button", { name: "Save the link" }).click();

  for (const participant of [page, studentPage]) {
    await expect(joinLink(participant)).toHaveAttribute("href", LINK, { timeout: 10_000 });
    await expect(panel(participant, "Whiteboards")).toBeVisible();
  }
});

test("the board and the chat work in the tab next to Google Meet", async ({ browser }, testInfo) => {
  test.setTimeout(120_000);
  const { tutor, student, studentCardId, lessonId, lessonUrl } = await createMeetLesson(LINK);
  const chatId = randomUUID();
  await withDatabase(async (db) => {
    await db.insert(chatTable).values({ id: chatId, tutorId: tutor.id, studentId: studentCardId });
    await db
      .insert(chatMemberTable)
      .values([tutor, student].map(({ id }) => ({ chatId, userId: id, createdAt: new Date(0) })));
  });
  const openPage = async () =>
    (await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] })).newPage();
  const [page, studentPage] = await Promise.all([openPage(), openPage()]);
  await openAs(page, tutor.email, "/dashboard");
  await page.request.post("/api/v1/boards", { data: { name: "Fractions", lessonId } });
  await page.goto(lessonUrl);
  await page.getByRole("switch", { name: "Open to students" }).click();
  await expect(page.getByRole("switch", { name: "Open to students" })).toBeChecked();

  await page.goto(`${lessonUrl}/call`);
  await openAs(studentPage, student.email, `${lessonUrl}/call`);
  for (const participant of [page, studentPage]) {
    await panel(participant, "Whiteboards").getByRole("button", { name: "Fractions", exact: true }).click();
  }
  await expect(canvas(page)).toBeVisible({ timeout: 30_000 });
  await expect(canvas(studentPage)).toBeVisible({ timeout: 30_000 });
  await draw(studentPage, "Rectangle", [300, 150], [400, 250]);
  await expectShapes(page, ["rectangle"]);

  await panel(page, "Chat").getByRole("textbox", { name: "Message" }).fill("Open the first exercise");
  await panel(page, "Chat").getByRole("button", { name: "Send" }).click();
  await expect(panel(studentPage, "Chat").getByText("Open the first exercise")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("board-and-chat.png") });

  await sendFiles(page, [PDF_FILE]);
  await panel(page, "Chat").getByRole("button", { name: "Exercises.pdf" }).click();
  await page.getByRole("button", { name: "Show to everyone" }).click();
  await expect(page.getByText("The file is shown to everyone in the lesson")).toBeVisible();
  await expect(panel(studentPage, "Shown to all").getByText("Unit 1. Present Perfect")).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("student-sees-material.png") });
});
