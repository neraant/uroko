import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { messageTable } from "@workspace/database/schema/chat.schema";
import { homeworkTable, homeworkWorkTable } from "@workspace/database/schema/homework.schema";
import { createDirectChat } from "./chat-helpers";
import { changeLanguage, signIn, waitForMail, withDatabase } from "./helpers";
import { call } from "./homework-helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

const inHours = (hours: number) => new Date(Date.now() + hours * HOUR_MS);

test("reminders about a lesson, homework and unread messages arrive on time and lead to the right screens", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(150_000);
  const { tutor, student, studentId, path } = await createDirectChat({ openedAt: inHours(-48) });
  const homeworkId = randomUUID();
  await withDatabase(async (db) => {
    const givenAt = inHours(-48);
    const homework = { id: homeworkId, tutorId: tutor.id, title: "Essay about autumn" };
    await db.insert(homeworkTable).values({ ...homework, dueAt: inHours(23.9), assignedAt: givenAt });
    await db.insert(homeworkWorkTable).values({ id: randomUUID(), homeworkId, studentId, createdAt: givenAt });
    await db.insert(messageTable).values(
      ["Hello!", "How is the essay going?"].map((text) => ({
        id: randomUUID(),
        chatId: path.split("/").pop() ?? "",
        authorId: tutor.id,
        text,
        createdAt: inHours(-0.6),
      })),
    );
  });

  await signIn(page, tutor.email);
  await page.waitForURL("/dashboard");
  const remindAt = Math.ceil((Date.now() + 5_000) / MINUTE_MS) * MINUTE_MS;
  const lesson = await call<{ id: string }>(page, "POST", "/lessons", {
    studentId,
    groupId: null,
    startsAt: new Date(remindAt + HOUR_MS),
    durationMinutes: 60,
    price: 20_00,
    format: "uroko",
  });

  const studentContext = await browser.newContext({ reducedMotion: "reduce" });
  const studentPage = await studentContext.newPage();
  await signIn(studentPage, student.email);
  await studentPage.waitForURL("/dashboard");
  await studentPage.getByRole("button", { name: /^Notifications/ }).click();
  const center = studentPage.getByRole("dialog", { name: "Notifications" });
  await expect(center.getByRole("link", { name: "Lesson in 1 hour: James Miller" })).toBeVisible({ timeout: 80_000 });
  await expect(center.getByRole("link", { name: "Homework due soon: Essay about autumn" })).toBeVisible();
  await expect(center.getByRole("link", { name: "2 unread messages" })).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("center.png") });

  const lessonMail = await waitForMail(page, { to: student.email, subject: "Lesson in 1 hour: James Miller" });
  await studentPage.goto(lessonMail.link);
  await expect(studentPage).toHaveURL(`/lessons/${lesson.id}/call`);
  const homeworkMail = await waitForMail(page, {
    to: student.email,
    subject: "Homework due soon: Essay about autumn",
  });
  await studentPage.goto(homeworkMail.link);
  await expect(studentPage).toHaveURL(`/homework/${homeworkId}`);
  const chatMail = await waitForMail(page, { to: student.email, subject: "2 unread messages" });
  await studentPage.goto(chatMail.link);
  await expect(studentPage).toHaveURL(path);
  await expect(studentPage.getByText("How is the essay going?")).toBeVisible();

  const tutorMail = await waitForMail(page, { to: tutor.email, subject: "Lesson in 1 hour: Mia Novak" });
  expect(tutorMail.text).toContain("Students can join 10 minutes before the start.");

  await studentPage.goto("/dashboard");
  await changeLanguage(studentPage, "Mia Novak", "ru");
  await studentPage.setViewportSize({ width: 390, height: 844 });
  await studentPage.getByRole("button", { name: /^Уведомления/ }).click();
  await expect(studentPage.getByRole("link", { name: "Урок через 1 час: James Miller" })).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("phone-ru.png") });
  await studentContext.close();
});
