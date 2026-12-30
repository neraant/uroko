import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { studentTable } from "@workspace/database/schema/student.schema";
import { changeLanguage, createUser, signIn, waitForMail, withDatabase } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const PHONE = { width: 390, height: 844 };
const DAY_MS = 24 * 3_600_000;

async function connectStudent() {
  const tutor = await createUser("tutor", "Anna Petrova");
  const student = await createUser("student", "Mia Novak");
  const studentId = randomUUID();
  await withDatabase(async (db) => {
    await db
      .insert(studentTable)
      .values({ id: studentId, tutorId: tutor.id, userId: student.id, name: "Mia Novak", currency: "EUR" });
  });
  return { tutor, student, studentId };
}

async function createLesson(page: Page, studentId: string): Promise<string> {
  const startsAt = new Date(Date.now() + 2 * DAY_MS).toISOString();
  const lesson = { studentId, groupId: null, startsAt, durationMinutes: 60, price: 20_00, format: "uroko" };
  const response = await page.request.post("/api/v1/lessons", { data: lesson });
  expect(response.status()).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

async function giveHomework(page: Page, studentId: string, title: string): Promise<void> {
  const homework = { title, description: "", links: [], fileIds: [], dueAt: null, groupId: null, lessonId: null };
  const response = await page.request.post("/api/v1/homework", {
    data: { ...homework, studentIds: [studentId], isAssigned: true },
  });
  expect(response.status()).toBe(201);
}

test("a new lesson reaches the open page and the mailbox of the student, and both lead to it", async ({
  page,
  browser,
}, testInfo) => {
  const { tutor, student, studentId } = await connectStudent();
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");
  const studentContext = await browser.newContext({ reducedMotion: "reduce" });
  const studentPage = await studentContext.newPage();
  await signIn(studentPage, student.email);
  await expect(studentPage).toHaveURL("/dashboard");

  await studentPage.getByRole("button", { name: "Notifications", exact: true }).click();
  await expect(studentPage.getByRole("heading", { name: "All quiet" })).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("empty.png") });
  await studentPage.keyboard.press("Escape");

  const lessonId = await createLesson(page, studentId);
  await studentPage.getByRole("button", { name: "Notifications, 1 unread" }).click();
  await giveHomework(page, studentId, "Essay about my city");
  const center = studentPage.getByRole("dialog", { name: "Notifications" });
  await expect(center.getByRole("listitem")).toHaveCount(2);
  await expect(center.getByRole("listitem").first()).toContainText("New homework: Essay about my city");
  await studentPage.screenshot({ path: testInfo.outputPath("center.png") });

  await center.getByRole("link", { name: "New lesson: Anna Petrova" }).click();
  await expect(studentPage).toHaveURL(`/lessons/${lessonId}`);
  await expect(center).toBeHidden();
  await expect(studentPage.getByRole("button", { name: "Notifications, 1 unread" })).toBeVisible();
  await expect(studentPage.getByRole("heading", { level: 1, name: "Anna Petrova" })).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("badge.png") });

  await studentPage.getByRole("button", { name: "Notifications, 1 unread" }).click();
  await center.getByRole("button", { name: "Mark all as read" }).click();
  await expect(center.getByRole("img", { name: "Unread" })).toHaveCount(0);
  await studentPage.reload();
  await expect(studentPage.getByRole("button", { name: "Notifications", exact: true })).toBeVisible();

  const mail = await waitForMail(page, { to: student.email, subject: "New lesson: Anna Petrova" });
  await studentPage.goto(mail.link);
  await expect(studentPage).toHaveURL(`/lessons/${lessonId}`);
  await studentContext.close();
});

test("a student turns off emails about lessons and still sees them in Uroko, on a phone and in Russian", async ({
  page,
  browser,
}, testInfo) => {
  const { tutor, student, studentId } = await connectStudent();
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");
  await page.goto("/settings/notifications");
  await expect(page.getByRole("switch")).toHaveCount(3);
  await page.screenshot({ path: testInfo.outputPath("tutor-settings.png"), fullPage: true });

  const studentContext = await browser.newContext({ reducedMotion: "reduce" });
  const studentPage = await studentContext.newPage();
  await signIn(studentPage, student.email);
  await expect(studentPage).toHaveURL("/dashboard");
  await studentPage.goto("/settings/notifications");
  const lessonSwitch = studentPage.getByRole("switch", { name: "New, moved and cancelled lessons" });
  await expect(lessonSwitch).toBeChecked();
  await lessonSwitch.click();
  await expect(lessonSwitch).toBeEnabled();
  await studentPage.reload();
  await expect(lessonSwitch).not.toBeChecked();
  await expect(studentPage.getByRole("switch", { name: "New homework" })).toBeChecked();
  await studentPage.screenshot({ path: testInfo.outputPath("student-settings.png"), fullPage: true });
  await changeLanguage(studentPage, "Mia Novak", "ru");

  await createLesson(page, studentId);
  await giveHomework(page, studentId, "Эссе");
  await waitForMail(page, { to: student.email, subject: "Новое задание: Эссе" });
  const mailbox = await page.request.get("/api/dev-mail", { params: { to: student.email } });
  expect(await mailbox.json()).toHaveLength(1);

  await studentPage.setViewportSize(PHONE);
  await studentPage.screenshot({ path: testInfo.outputPath("phone-settings-ru.png"), fullPage: true });
  await studentPage.getByRole("button", { name: "Уведомления, 2 непрочитанных" }).click();
  await expect(studentPage.getByRole("link", { name: "Новый урок: Anna Petrova" })).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("phone-center-ru.png") });
  await studentContext.close();
});

test("a failed list offers to try again", async ({ page }, testInfo) => {
  const { student } = await connectStudent();
  await signIn(page, student.email);
  await expect(page).toHaveURL("/dashboard");
  await page.route("**/api/rpc/notification/list**", (route) => route.fulfill({ status: 500, body: "{}" }));

  await page.getByRole("button", { name: "Notifications", exact: true }).click();
  const retry = page.getByRole("dialog").getByRole("button", { name: "Try again" });
  await expect(retry).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: testInfo.outputPath("error.png") });
  await page.unroute("**/api/rpc/notification/list**");
  await retry.click();
  await expect(page.getByRole("heading", { name: "All quiet" })).toBeVisible();
});
