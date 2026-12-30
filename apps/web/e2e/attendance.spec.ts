import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { changeLanguage, createUser, signIn, withDatabase } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

async function addGroup(tutorId: string, userId: string): Promise<string> {
  const [miaId, leoId, groupId] = [randomUUID(), randomUUID(), randomUUID()];
  await withDatabase(async (db) => {
    await db.insert(studentTable).values([
      { id: miaId, tutorId, userId, name: "Mia Novak", currency: "EUR" },
      { id: leoId, tutorId, name: "Leo Brown", currency: "EUR" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: groupId, tutorId, name: "English A2", lessonPrice: 15_00, currency: "EUR" });
    await db.insert(groupMemberTable).values([
      { groupId, studentId: miaId },
      { groupId, studentId: leoId, lessonPrice: 12_00 },
    ]);
  });
  return groupId;
}

async function createLesson(page: Page, groupId: string, startsAt: Date): Promise<string> {
  const response = await page.request.post("/api/v1/lessons", {
    data: { studentId: null, groupId, startsAt, durationMinutes: 60, price: 15_00, format: "in_person" },
  });
  const { id } = (await response.json()) as { id: string };
  return id;
}

test("a tutor marks attendance, writes a summary and corrects the status, and the student sees it", async ({
  page,
  browser,
}, testInfo) => {
  const tutor = await createUser("tutor", "Anna Petrova");
  const student = await createUser("student", "Mia Novak");
  const groupId = await addGroup(tutor.id, student.id);
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");
  const lessonId = await createLesson(page, groupId, new Date(Date.now() - 2 * 3_600_000));

  await page.goto(`/lessons/${lessonId}`);
  const attendance = page.getByRole("region", { name: "Attendance" });
  const payment = page.getByRole("region", { name: "Payment" });
  const leo = attendance.getByRole("group", { name: "Leo Brown" });
  await expect(page.getByText("Completed", { exact: true })).toBeVisible();
  await expect(payment).toContainText("€15");
  await expect(payment).toContainText("€12");
  await expect(leo.getByRole("checkbox", { name: "Attended" })).toBeChecked();
  await expect(leo.getByRole("checkbox", { name: "Charge for the lesson" })).toBeHidden();

  await leo.getByRole("checkbox", { name: "Attended" }).press("Space");
  await expect(leo.getByRole("checkbox", { name: "Charge for the lesson" })).toBeChecked();
  await expect(payment).toContainText("€12");
  await leo.getByRole("checkbox", { name: "Charge for the lesson" }).press("Space");
  await expect(payment).not.toContainText("€12");
  await expect(payment).toContainText("€15");

  await attendance.getByLabel("Summary").fill("Past Simple.\nRepeat page 12.");
  await attendance.getByRole("button", { name: "Save summary" }).click();
  await expect(page.getByText("Summary saved")).toBeVisible();
  await page.reload();
  await expect(leo.getByRole("checkbox", { name: "Attended" })).not.toBeChecked();
  await expect(leo.getByRole("checkbox", { name: "Charge for the lesson" })).not.toBeChecked();
  await expect(attendance.getByLabel("Summary")).toHaveValue("Past Simple.\nRepeat page 12.");
  await page.screenshot({ path: testInfo.outputPath("tutor.png"), fullPage: true });

  const studentContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const studentPage = await studentContext.newPage();
  await signIn(studentPage, student.email);
  await expect(studentPage).toHaveURL("/dashboard");
  await studentPage.goto(`/lessons/${lessonId}`);
  const own = studentPage.getByRole("region", { name: "Attendance" });
  await expect(own).toContainText("You were at this lesson.");
  await expect(own).toContainText("Repeat page 12.");
  await expect(own.getByRole("checkbox")).toHaveCount(0);
  await expect(own.getByRole("button")).toHaveCount(0);
  await expect(studentPage.getByText("Leo Brown")).toBeHidden();
  await studentPage.screenshot({ path: testInfo.outputPath("student-phone.png"), fullPage: true });
  await studentContext.close();

  await attendance.getByRole("button", { name: "The lesson did not take place" }).click();
  await expect(attendance).toContainText("This lesson did not take place.");
  await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
  await expect(payment).not.toContainText("€15");
  await page.screenshot({ path: testInfo.outputPath("cancelled.png"), fullPage: true });
  await attendance.getByRole("button", { name: "The lesson took place" }).click();
  await expect(payment).toContainText("€15");
  await expect(attendance.getByLabel("Summary")).toHaveValue("Past Simple.\nRepeat page 12.");

  await page.route("**/api/rpc/lesson/markAttendance", (route) => route.abort());
  await leo.getByRole("checkbox", { name: "Attended" }).click();
  await expect(leo.getByRole("checkbox", { name: "Attended" })).not.toBeChecked();
  await page.screenshot({ path: testInfo.outputPath("failed.png"), fullPage: true });

  await changeLanguage(page, "Anna Petrova", "ru");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("region", { name: "Посещаемость" }).getByLabel("Итоги урока")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("tutor-phone-russian.png"), fullPage: true });
});

test("a lesson completes by itself when its time is over", async ({ page }) => {
  test.setTimeout(150_000);
  const tutor = await createUser("tutor", "Anna Petrova");
  const student = await createUser("student", "Mia Novak");
  const groupId = await addGroup(tutor.id, student.id);
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");
  const lessonId = await createLesson(page, groupId, new Date(Date.now() - 3_600_000 + 5_000));
  await page.goto(`/lessons/${lessonId}`);
  await expect(page.getByText("Scheduled", { exact: true })).toBeVisible();

  await expect
    .poll(async () => (await page.request.get(`/api/v1/lessons/${lessonId}`)).text(), {
      timeout: 100_000,
      intervals: [2_000],
    })
    .toContain('"status":"completed"');
  await page.reload();
  await expect(page.getByRole("region", { name: "Payment" })).toContainText("€15");
});
