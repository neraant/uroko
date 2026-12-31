import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createUser, signIn, signUp, waitForForm, withDatabase } from "./helpers";
import { inDays } from "./homework-helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

// P02 and P03 add the screens for groups and invitations.
async function addStudents(tutorId: string, userId: string): Promise<string> {
  const [miaId, leoId, groupId] = [randomUUID(), randomUUID(), randomUUID()];
  await withDatabase(async (db) => {
    await db.insert(studentTable).values([
      { id: miaId, tutorId, userId, name: "Mia Novak", lessonPrice: 25_00, currency: "EUR" },
      { id: leoId, tutorId, name: "Leo Brown", currency: "EUR" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: groupId, tutorId, name: "English A2", lessonPrice: 15_00, currency: "EUR" });
    await db.insert(groupMemberTable).values([
      { groupId, studentId: miaId, lessonPrice: 12_00 },
      { groupId, studentId: leoId },
    ]);
  });
  return miaId;
}

async function chooseAudience(page: Page, name: string): Promise<void> {
  await page.getByLabel("Student or group").fill(name);
  await page.getByRole("option", { name }).click();
}

async function chooseTomorrow(page: Page, time: string): Promise<void> {
  const tomorrow = new Date(Date.now() + 24 * 3_600_000);
  const month = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(tomorrow);
  const day = new RegExp(`${month} ${tomorrow.getUTCDate()}(st|nd|rd|th), ${tomorrow.getUTCFullYear()}`);
  await page.getByLabel("Date", { exact: true }).click();
  if (tomorrow.getUTCDate() === 1) {
    await page.getByRole("button", { name: /next month/i }).click();
  }
  await page.getByRole("button", { name: day }).click();
  await page.getByLabel("Start", { exact: true }).fill(time);
  await page.getByLabel("Start", { exact: true }).press("Tab");
}

test("a tutor plans lessons, is warned about an overlap, and the student sees them at once", async ({
  page,
  browser,
}, testInfo) => {
  const tutor = await createUser("tutor", "Anna Petrova");
  const student = await createUser("student", "Mia Novak");
  const miaId = await addStudents(tutor.id, student.id);
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");

  await page.goto(`/students/${miaId}/lessons`);
  await expect(page.getByText("Not a single lesson in sight")).toBeVisible();
  await page.getByRole("link", { name: "New lesson" }).click();
  await waitForForm(page);
  await expect(page.getByLabel("Student or group")).toHaveValue("Mia Novak");
  await expect(page.getByLabel("Price")).toHaveValue("25");

  await page.getByRole("button", { name: "Create lesson" }).click();
  await expect(page.getByLabel("Start", { exact: true })).toHaveAccessibleDescription(/Fill in this field/);
  await page.screenshot({ path: testInfo.outputPath("invalid.png"), fullPage: true });

  await chooseTomorrow(page, "18:00");
  await page.getByRole("button", { name: "Create lesson" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mia Novak" })).toBeVisible();
  await expect(page.getByText("€25")).toBeVisible();
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText([
    "Call",
    "Materials",
    "Whiteboards",
    "Homework",
    "Recordings",
    "Attendance",
    "Payment",
  ]);
  await page.screenshot({ path: testInfo.outputPath("lesson.png"), fullPage: true });
  const lessonUrl = page.url();

  await page.goto("/lessons/new");
  await waitForForm(page);
  await chooseAudience(page, "English A2");
  await expect(page.getByLabel("Price per student")).toHaveValue("15");
  await chooseTomorrow(page, "18:30");
  await expect(page.getByText("You already have plans at this time")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("overlap.png"), fullPage: true });
  await page.getByRole("radio", { name: "In person" }).click();
  await page.getByRole("button", { name: "Create lesson" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "English A2" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Participants" }).getByRole("listitem")).toHaveCount(2);
  await expect(page.getByText("€12")).toBeVisible();
  await expect(page.getByText("€15")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("group-lesson.png"), fullPage: true });

  const studentContext = await browser.newContext();
  const studentPage = await studentContext.newPage();
  await signIn(studentPage, student.email);
  await expect(studentPage).toHaveURL("/dashboard");
  await studentPage.setViewportSize({ width: 390, height: 844 });
  await studentPage.goto(`/calendar?view=list&date=${inDays(1).toISOString().slice(0, 10)}`);
  await expect(studentPage.getByText("Anna Petrova")).toBeVisible();
  await expect(studentPage.getByText("English A2")).toBeVisible();
  await expect(studentPage.getByRole("link", { name: "New lesson" })).toBeHidden();
  await studentPage.screenshot({ path: testInfo.outputPath("student-list.png"), fullPage: true });
  await studentPage.getByText("English A2").click();
  await expect(studentPage.getByText("€12")).toBeVisible();
  await expect(studentPage.getByText("Leo Brown")).toBeHidden();
  await studentPage.screenshot({ path: testInfo.outputPath("student-lesson.png"), fullPage: true });
  await studentContext.close();

  const strangerContext = await browser.newContext();
  const strangerPage = await strangerContext.newPage();
  await signUp(strangerPage, "Stranger");
  await strangerPage.goto(lessonUrl);
  await expect(strangerPage.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await strangerContext.close();
});
