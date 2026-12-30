import { expect, type Page, test } from "@playwright/test";
import { signUp } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

async function addStudentWithLesson(page: Page): Promise<string> {
  const created = await page.request.post("/api/v1/students", { data: { name: "Mia Novak", currency: "EUR" } });
  const { id: studentId } = (await created.json()) as { id: string };
  const lesson = await page.request.post("/api/v1/lessons", {
    data: {
      studentId,
      groupId: null,
      startsAt: "2026-03-02T10:00:00Z",
      durationMinutes: 60,
      price: 25_00,
      format: "in_person",
    },
  });
  expect(lesson.status()).toBe(201);
  return studentId;
}

const chargeRow = (page: Page, name: string) =>
  page
    .getByRole("main")
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { level: 3, name }) });

test("a tutor adds a charge, corrects it, gives a lesson discount and deletes the charge", async ({
  page,
}, testInfo) => {
  await signUp(page);
  const studentId = await addStudentWithLesson(page);
  await page.goto(`/students/${studentId}/payments`);
  await expect(chargeRow(page, "Lesson")).toContainText("€25");

  await page.getByRole("button", { name: "Add charge" }).click();
  const dialog = page.getByRole("dialog", { name: "New charge" });
  await dialog.getByLabel("What for").fill("Textbook");
  await dialog.getByLabel("Amount").fill("18.50");
  await dialog.getByLabel("Discount").fill("20");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByLabel("Discount")).toHaveAccessibleDescription(/can’t be larger than the amount/);
  await page.screenshot({ path: testInfo.outputPath("discount-too-large.png") });
  await dialog.getByLabel("Discount").fill("");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(chargeRow(page, "Textbook")).toContainText("€18.50");

  await chargeRow(page, "Textbook").getByRole("button", { name: "Edit" }).click();
  const edit = page.getByRole("dialog", { name: "Edit charge" });
  await expect(edit.getByLabel("Amount")).toHaveValue("18.50");
  await edit.getByLabel("Amount").fill("20");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(chargeRow(page, "Textbook")).toContainText("€20");

  await chargeRow(page, "Lesson").getByRole("button", { name: "Discount" }).click();
  await page.getByRole("textbox", { name: "Discount" }).fill("5");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(chargeRow(page, "Lesson")).toContainText("€20");
  await expect(chargeRow(page, "Lesson")).toContainText("Discount €5");
  await page.screenshot({ path: testInfo.outputPath("charges.png"), fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath("charges-phone.png"), fullPage: true });
  await chargeRow(page, "Textbook").getByRole("button", { name: "Delete" }).click();
  await page.screenshot({ path: testInfo.outputPath("delete.png") });
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(chargeRow(page, "Textbook")).toHaveCount(0);

  await page.reload();
  await expect(chargeRow(page, "Lesson")).toContainText("€20");
  await expect(chargeRow(page, "Lesson")).toContainText("Discount €5");
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["Lesson"]);
  const saved = await page.request.get(`/api/v1/students/${studentId}/charges`);
  expect(await saved.json()).toMatchObject([{ kind: "lesson", amount: 25_00, discount: 5_00 }]);
});

test("another tutor cannot open the charges of the student", async ({ page, browser }, testInfo) => {
  await signUp(page);
  const studentId = await addStudentWithLesson(page);

  const stranger = await browser.newPage();
  await signUp(stranger, "Grace Hopper");
  const response = await stranger.request.get(`/api/v1/students/${studentId}/charges`);
  expect(response.status()).toBe(404);
  await stranger.goto(`/students/${studentId}/payments`);
  await expect(stranger.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(stranger.getByText("€25")).toHaveCount(0);
  await stranger.screenshot({ path: testInfo.outputPath("not-found.png") });
  await stranger.close();
});
