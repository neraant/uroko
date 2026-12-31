import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { studentTable } from "@workspace/database/schema/student.schema";
import { changeLanguage, createUser, signIn, waitForForm, withDatabase } from "./helpers";
import { inDays } from "./homework-helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

async function addStudent(tutorId: string, userId: string): Promise<string> {
  const id = randomUUID();
  await withDatabase(async (db) => {
    await db.insert(studentTable).values({
      id,
      tutorId,
      userId,
      name: "Mia Novak",
      lessonPrice: 25_00,
      currency: "EUR",
    });
  });
  return id;
}

async function waitForTutorTimeZone(page: Page): Promise<void> {
  const timeZone = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  await expect(page.getByLabel("Start", { exact: true })).toHaveAccessibleDescription(timeZone, { timeout: 15_000 });
}

async function chooseTomorrow(page: Page, time: string): Promise<void> {
  const tomorrow = new Date(Date.now() + 24 * 3_600_000);
  const month = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(tomorrow);
  const day = new RegExp(`${month} ${tomorrow.getUTCDate()}(st|nd|rd|th), ${tomorrow.getUTCFullYear()}`);
  await waitForTutorTimeZone(page);
  await page.getByLabel("Date", { exact: true }).click();
  if (tomorrow.getUTCDate() === 1) {
    await page.getByRole("button", { name: /next month/i }).click();
  }
  await page.getByRole("button", { name: day }).click();
  await page.getByLabel("Start", { exact: true }).fill(time);
  await page.getByLabel("Start", { exact: true }).press("Tab");
}

test("a tutor creates a weekly series and changes this and the following lessons", async ({
  page,
  browser,
}, testInfo) => {
  const tutor = await createUser("tutor", "Anna Petrova");
  const student = await createUser("student", "Mia Novak");
  const miaId = await addStudent(tutor.id, student.id);
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");

  await page.goto(`/lessons/new?with=student:${miaId}`);
  await waitForForm(page);
  await page.reload();
  await waitForForm(page);
  await chooseTomorrow(page, "18:00");
  await page.getByRole("checkbox", { name: "Repeat" }).click();
  await page.getByRole("radio", { name: "After a number of lessons" }).click();
  await page.getByLabel("Number of lessons", { exact: true }).fill("4");
  await page.getByRole("button", { name: "Create series" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mia Novak" })).toBeVisible();
  await expect(page.getByText("This lesson is part of a series.")).toBeVisible();
  await expect(page.getByText(/6:00.*7:00/)).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: testInfo.outputPath("series-lesson.png"), fullPage: true });

  await page.goto(`/students/${miaId}/lessons`);
  await expect(page.getByRole("link", { name: /Mia Novak/ })).toHaveCount(4);
  await expect(page.getByText(/6:00.*7:00/).first()).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: testInfo.outputPath("series-list.png"), fullPage: true });

  await page
    .getByRole("link", { name: /Mia Novak/ })
    .nth(1)
    .click();
  await page.getByRole("link", { name: "Change" }).click();
  await waitForForm(page);
  await page.getByRole("radio", { name: "This and the following lessons" }).click();
  await page.getByLabel("Topic", { exact: true }).fill("Speaking");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Speaking")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("series-changed.png"), fullPage: true });

  await page.goto(`/students/${miaId}/lessons`);
  await page
    .getByRole("link", { name: /Mia Novak/ })
    .first()
    .click();
  await expect(page.getByText("Speaking")).toBeHidden();

  await page.getByRole("button", { name: "Edit materials" }).click();
  await page.getByLabel("Topic", { exact: true }).fill("Listening");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Listening")).toBeVisible();
  await page.getByRole("link", { name: "Change" }).click();
  await waitForForm(page);
  await page.getByRole("radio", { name: "The whole series" }).click();
  await page.getByLabel("Duration, minutes").fill("45");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/6:00.*6:45/)).toBeVisible();
  await page.goto(`/students/${miaId}/lessons`);
  await page
    .getByRole("link", { name: /Mia Novak/ })
    .last()
    .click();
  await expect(page.getByText("Speaking")).toBeVisible();
  await expect(page.getByText(/6:00.*6:45/)).toBeVisible();

  const studentContext = await browser.newContext();
  const studentPage = await studentContext.newPage();
  await signIn(studentPage, student.email);
  await expect(studentPage).toHaveURL("/dashboard");
  await studentPage.goto(`/calendar?view=list&date=${inDays(1).toISOString().slice(0, 10)}`);
  await expect(studentPage.getByText("Anna Petrova").first()).toBeVisible();
  await expect(studentPage.getByText(/6:00.*6:45/).first()).toBeVisible({ timeout: 15_000 });
  await studentPage.screenshot({ path: testInfo.outputPath("student-series.png"), fullPage: true });
  await studentContext.close();
});

test("the series form is in Russian on a phone", async ({ page }, testInfo) => {
  const tutor = await createUser("tutor", "Anna Petrova");
  const student = await createUser("student", "Mia Novak");
  await addStudent(tutor.id, student.id);
  await signIn(page, tutor.email);
  await changeLanguage(page, "Anna Petrova", "ru");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/lessons/new");
  await waitForForm(page);
  await page.getByRole("checkbox", { name: "Повторять" }).click();
  await expect(page.getByText("Дни недели")).toBeVisible();
  await expect(page.getByRole("button", { name: "Создать серию" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("series-ru.png"), fullPage: true });
});
