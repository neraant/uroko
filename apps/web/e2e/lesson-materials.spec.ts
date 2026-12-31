import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { changeLanguage, createUser, signIn, signUp, withDatabase } from "./helpers";
import { PDF_FILE, TEXT_FILE } from "./sample-files";

const MINUTE_MS = 60_000;

test.use({
  contextOptions: { reducedMotion: "reduce" },
  launchOptions: {
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  },
});

async function createLesson() {
  const tutor = await createUser("tutor", "Anna Petrova");
  const student = await createUser("student", "Mia Novak");
  const [studentId, lessonId] = [randomUUID(), randomUUID()];
  const startsAt = new Date(Date.now() + 5 * MINUTE_MS);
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
    });
    await db.insert(lessonParticipantTable).values({ lessonId, studentId, price: 0, currency: "EUR" });
  });
  return { tutor, student, lessonUrl: `/lessons/${lessonId}` };
}

const getMaterials = (page: Page, name = "Materials") => page.getByRole("region", { name, exact: true });

test("a tutor adds a topic, plan and files, and the student sees them", async ({ page, browser }, testInfo) => {
  test.setTimeout(90_000);
  const { tutor, student, lessonUrl } = await createLesson();
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");
  await page.goto(lessonUrl);

  const materials = getMaterials(page);
  await expect(materials.getByText("Add a plan and files")).toBeVisible();
  await materials.getByRole("button", { name: "Edit materials" }).press("Enter");
  await expect(materials.getByLabel("Topic")).toBeFocused();
  await materials.getByLabel("Topic").fill("Past Simple");
  await materials.getByLabel("Plan").fill("1. Warm-up\n2. Irregular verbs");
  await materials
    .getByLabel("Choose files or drop them here")
    .setInputFiles([PDF_FILE, TEXT_FILE, { ...TEXT_FILE, name: "setup.exe" }]);
  await expect(materials.getByText("Uploaded")).toHaveCount(2);
  await materials.getByRole("button", { name: "Save" }).click();
  await expect(materials.getByText("Some files didn’t upload.")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("form.png"), fullPage: true });

  await materials.getByRole("button", { name: "Remove setup.exe" }).click();
  await materials.getByRole("button", { name: "Save" }).click();
  await expect(materials.getByRole("button", { name: "Edit materials" })).toBeFocused();
  await expect(materials.getByText("2. Irregular verbs")).toBeVisible();
  await expect(page.getByText("Past Simple")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("lesson.png"), fullPage: true });

  const studentContext = await browser.newContext();
  const studentPage = await studentContext.newPage();
  await signIn(studentPage, student.email);
  await expect(studentPage).toHaveURL("/dashboard");
  await changeLanguage(studentPage, "Mia Novak", "ru");
  await studentPage.setViewportSize({ width: 390, height: 844 });
  await studentPage.goto(lessonUrl);
  const shown = getMaterials(studentPage, "Материалы");
  await expect(shown.getByText("2. Irregular verbs")).toBeVisible();
  await expect(studentPage.getByText("Past Simple")).toBeVisible();
  await expect(shown.getByRole("link", { name: "Vocabulary.txt" })).toBeVisible();
  await expect(shown.getByRole("button", { name: "Изменить материалы" })).toBeHidden();
  await studentPage.screenshot({ path: testInfo.outputPath("student-ru.png"), fullPage: true });
  await shown.getByRole("button", { name: "Exercises.pdf" }).click();
  await expect(studentPage.getByRole("dialog").getByText("Unit 1. Present Perfect")).toBeVisible();
  await studentContext.close();

  await materials.getByRole("button", { name: "Edit materials" }).click();
  await materials.getByRole("button", { name: "Remove Vocabulary.txt" }).click();
  await materials.getByRole("button", { name: "Save" }).click();
  await expect(materials.getByRole("button", { name: "Edit materials" })).toBeVisible();
  await page.reload();
  await expect(materials.getByRole("button", { name: "Exercises.pdf" })).toBeVisible();
  await expect(materials.getByRole("link", { name: "Vocabulary.txt" })).toBeHidden();

  await page.goto(`${lessonUrl}/call`);
  await page.getByRole("button", { name: "Join the call" }).click();
  await page.getByRole("button", { name: "Plan", exact: true }).click();
  await expect(getMaterials(page, "Plan").getByText("2. Irregular verbs")).toBeVisible();
  await page.getByRole("button", { name: "Materials", exact: true }).click();
  await getMaterials(page).getByRole("button", { name: "Exercises.pdf" }).click();
  await expect(getMaterials(page).getByText("Unit 1. Present Perfect")).toBeVisible();
  await expect(page.getByRole("button", { name: "Leave the call" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("call.png"), fullPage: true });
});

test("a file of a lesson does not open for another tutor", async ({ page, browser }) => {
  const { tutor, lessonUrl } = await createLesson();
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");
  await page.goto(lessonUrl);
  const materials = getMaterials(page);
  await materials.getByRole("button", { name: "Edit materials" }).click();
  await materials.getByLabel("Choose files or drop them here").setInputFiles(TEXT_FILE);
  await expect(materials.getByText("Uploaded")).toBeVisible();
  await materials.getByRole("button", { name: "Save" }).click();
  await expect(materials.getByRole("button", { name: "Edit materials" })).toBeVisible();
  const fileUrl = await materials.getByRole("link", { name: "Vocabulary.txt" }).getAttribute("href");
  expect((await page.request.get(fileUrl ?? "")).status()).toBe(200);

  const strangerContext = await browser.newContext();
  const strangerPage = await strangerContext.newPage();
  await signUp(strangerPage, "Stranger");
  expect((await strangerPage.request.get(fileUrl ?? "")).status()).toBe(404);
  await strangerContext.close();
});
