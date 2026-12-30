import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { studentTable } from "@workspace/database/schema/student.schema";
import { changeLanguage, createUser, signIn, waitForForm, waitForMail, withDatabase } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const DAY_MS = 86_400_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10);

async function signInWithStudent(page: Page) {
  const tutor = await createUser("tutor", "Anna Petrova");
  const student = await createUser("student", "Mia Novak");
  const studentId = randomUUID();
  await withDatabase(async (db) => {
    await db
      .insert(studentTable)
      .values({ id: studentId, tutorId: tutor.id, userId: student.id, name: "Mia Novak", currency: "EUR" });
  });
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");
  return { student, studentId };
}

async function createLesson(page: Page, studentId: string): Promise<string> {
  const response = await page.request.post("/api/v1/lessons", {
    data: {
      studentId,
      groupId: null,
      startsAt: `${inDays(2)}T10:00:00.000Z`,
      durationMinutes: 60,
      price: 25_00,
      format: "in_person",
    },
  });
  expect(response.ok()).toBeTruthy();
  return ((await response.json()) as { id: string }).id;
}

async function createSeries(page: Page, studentId: string): Promise<string> {
  const response = await page.request.post("/api/v1/lessons/series", {
    data: {
      audience: { studentId },
      isoWeekdays: [1, 2, 3, 4, 5, 6, 7],
      intervalWeeks: 1,
      startDate: inDays(1),
      startTime: "10:00",
      timeZone: "UTC",
      end: { kind: "count", count: 3 },
      durationMinutes: 60,
      format: "in_person",
      meetUrl: null,
      price: 25_00,
      topic: null,
    },
  });
  expect(response.ok()).toBeTruthy();
  return ((await response.json()) as { id: string }).id;
}

async function readLessons(page: Page, studentId: string) {
  const response = await page.request.get("/api/v1/lessons", { params: { period: "upcoming", studentId } });
  expect(response.ok()).toBeTruthy();
  const { items } = (await response.json()) as {
    items: { id: string; startsAt: string; endsAt: string; status: string }[];
  };
  return items;
}

const openLesson = async (page: Page, id: string) => {
  await page.goto(`/lessons/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
};

test("a tutor moves a lesson, then cancels it with a charge, and the student sees why", async ({
  page,
  browser,
}, testInfo) => {
  const { student, studentId } = await signInWithStudent(page);
  const id = await createLesson(page, studentId);
  const [before] = await readLessons(page, studentId);
  await openLesson(page, id);

  await page.getByRole("button", { name: "Move" }).click();
  const move = page.getByRole("dialog", { name: "Move lesson" });
  await expect(move.getByText("You already have plans at this time")).toBeHidden();
  await move.getByLabel("Duration, minutes").fill("2");
  await move.getByRole("button", { name: "Move" }).click();
  await expect(move.getByLabel("Duration, minutes")).toHaveAttribute("aria-invalid", "true");
  await move.getByLabel("Duration, minutes").fill("90");
  await move.getByLabel("Start", { exact: true }).fill("20:15");
  await move.getByLabel("Start", { exact: true }).press("Tab");
  await move.getByLabel("Reason").fill("Dentist");
  await page.screenshot({ path: testInfo.outputPath("move.png") });
  await move.getByRole("button", { name: "Move" }).click();
  await expect(move).toBeHidden();
  await expect(page.getByText(/8:15.*9:45/)).toBeVisible();
  const [moved] = await readLessons(page, studentId);
  expect(moved?.startsAt).not.toBe(before?.startsAt);

  await page.getByRole("link", { name: "Change" }).click();
  await waitForForm(page);
  await expect(page.getByLabel("Reason")).toBeHidden();
  await page.getByLabel("Duration, minutes").fill("60");
  await page.getByLabel("Reason").fill("Shorter lesson");
  await page.screenshot({ path: testInfo.outputPath("change-duration.png"), fullPage: true });
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/8:15.*9:15/)).toBeVisible();

  await page.getByRole("button", { name: "Cancel lesson" }).click();
  const cancel = page.getByRole("dialog", { name: "Cancel lesson" });
  await expect(cancel.getByRole("checkbox")).not.toBeChecked();
  await cancel.getByLabel("Reason").fill("Mia wrote an hour before");
  await cancel.getByRole("checkbox", { name: "Charge for this lesson anyway" }).click();
  await page.screenshot({ path: testInfo.outputPath("cancel.png") });
  await cancel.getByRole("button", { name: "Cancel lesson" }).click();
  await expect(cancel).toBeHidden();
  await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
  await expect(page.getByText("Why it was cancelled: Mia wrote an hour before")).toBeVisible();
  await expect(page.getByRole("button", { name: "Move" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cancel lesson" })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("cancelled.png"), fullPage: true });
  const charges = await page.request.get(`/api/v1/students/${studentId}/charges`);
  expect(await charges.json()).toMatchObject([{ kind: "lesson", amount: 25_00 }]);

  const movedMail = await waitForMail(page, { to: student.email, subject: "Lesson rescheduled: Anna Petrova" });
  expect(movedMail.text).toMatch(/Was: .*Now: .*Reason: /s);
  const cancelledMail = await waitForMail(page, { to: student.email, subject: "Lesson cancelled: Anna Petrova" });
  expect(cancelledMail.text).toContain("Reason: Mia wrote an hour before");

  const studentContext = await browser.newContext();
  const studentPage = await studentContext.newPage();
  await signIn(studentPage, student.email);
  await expect(studentPage).toHaveURL("/dashboard");
  await studentPage.getByRole("button", { name: /^Notifications/ }).click();
  const center = studentPage.getByRole("dialog", { name: "Notifications" });
  await expect(center.getByRole("link", { name: "Lesson cancelled: Anna Petrova" })).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("notifications.png") });
  await openLesson(studentPage, id);
  await expect(studentPage.getByText("Why it was cancelled: Mia wrote an hour before")).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("student.png"), fullPage: true });
  await studentContext.close();
});

test("a tutor moves the whole series, then cancels this and the following lessons without a charge", async ({
  page,
}, testInfo) => {
  const { student, studentId } = await signInWithStudent(page);
  await createSeries(page, studentId);
  const [first, second] = await readLessons(page, studentId);

  await openLesson(page, first?.id ?? "");
  await page.getByRole("button", { name: "Move" }).click();
  const move = page.getByRole("dialog", { name: "Move lesson" });
  await move.getByRole("radio", { name: "The whole series" }).click();
  await expect(move.getByLabel("Date", { exact: true })).toBeHidden();
  await move.getByLabel("Start", { exact: true }).fill("20:15");
  await move.getByLabel("Start", { exact: true }).press("Tab");
  await page.screenshot({ path: testInfo.outputPath("move-series.png") });
  await move.getByRole("button", { name: "Move" }).click();
  await expect(move).toBeHidden();
  await page.goto(`/students/${studentId}/lessons`);
  await expect(page.getByText(/8:15.*9:15/)).toHaveCount(3);

  await openLesson(page, second?.id ?? "");
  await page.getByRole("button", { name: "Cancel lesson" }).click();
  const cancel = page.getByRole("dialog", { name: "Cancel lesson" });
  await cancel.getByRole("radio", { name: "This and the following lessons" }).click();
  await expect(cancel.getByRole("checkbox")).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("cancel-series.png") });
  await cancel.getByRole("button", { name: "Cancel lesson" }).click();
  await expect(cancel).toBeHidden();

  await waitForMail(page, { to: student.email, subject: "Lessons rescheduled: Anna Petrova" });
  await waitForMail(page, { to: student.email, subject: "Lessons cancelled: Anna Petrova" });
  const mailbox = await page.request.get("/api/dev-mail", { params: { to: student.email } });
  const subjects = ((await mailbox.json()) as { subject: string }[]).map(({ subject }) => subject);
  expect(subjects.filter((subject) => subject.startsWith("Lessons"))).toHaveLength(2);

  const statuses = (await readLessons(page, studentId)).map(({ status }) => status);
  expect(statuses).toEqual(["scheduled", "cancelled", "cancelled"]);
  const charges = await page.request.get(`/api/v1/students/${studentId}/charges`);
  expect(await charges.json()).toEqual([]);
});

test("a lesson cancelled in another tab cannot be moved, in Russian on a phone", async ({ page }, testInfo) => {
  const { studentId } = await signInWithStudent(page);
  const id = await createLesson(page, studentId);
  await changeLanguage(page, "Anna Petrova", "ru");
  await page.setViewportSize({ width: 390, height: 844 });
  await openLesson(page, id);
  await page.screenshot({ path: testInfo.outputPath("phone-lesson.png"), fullPage: true });
  await page.getByRole("button", { name: "Отменить урок" }).click();
  await expect(page.getByRole("dialog").getByLabel("Причина")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("phone-cancel.png") });
  await page.getByRole("button", { name: "Назад", exact: true }).click();

  await page.getByRole("button", { name: "Перенести" }).click();
  const cancelled = await page.request.post(`/api/v1/lessons/${id}/cancel`, { data: { scope: "lesson" } });
  expect(cancelled.ok()).toBeTruthy();
  await page.getByRole("dialog").getByRole("button", { name: "Перенести" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("только запланированный урок");
  await page.screenshot({ path: testInfo.outputPath("phone-move-error.png") });
});
