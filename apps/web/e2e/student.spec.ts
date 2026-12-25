import { expect, type Page, test } from "@playwright/test";
import { signUp, waitForForm } from "./helpers";

async function createByApi(page: Page, data: Record<string, unknown>): Promise<string> {
  const response = await page.request.post("/api/v1/students", { data });
  expect(response.status()).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

test.use({ contextOptions: { reducedMotion: "reduce" } });

const card = (page: Page) => page.getByRole("navigation", { name: "Student", exact: true });

test("a tutor adds the first student by name, fills in the card and keeps private notes", async ({
  page,
}, testInfo) => {
  await signUp(page);
  await page.goto("/students");
  await expect(page.getByText("No students yet")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("empty.png"), fullPage: true });

  await page.getByRole("button", { name: "Add the first student" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Add student" }).click();
  await expect(dialog.getByLabel("Name", { exact: true })).toHaveAccessibleDescription("Fill in this field");
  await page.screenshot({ path: testInfo.outputPath("create.png") });
  await dialog.getByLabel("Name", { exact: true }).fill("Mia Novak");
  await dialog.getByRole("button", { name: "Add student" }).click();

  await expect(page).toHaveURL(/\/students\/[\w-]+\/lessons$/);
  await expect(page.getByRole("heading", { level: 1, name: "Mia Novak" })).toBeVisible();

  await page.getByRole("button", { name: "Edit" }).click();
  await dialog.getByLabel("Subject").fill("English");
  await dialog.getByLabel("Lesson price").fill("25,50");
  await dialog.getByLabel("Email", { exact: true }).fill("mia@example.com");
  await dialog.getByLabel("Payer’s name").fill("Helen Novak");
  await dialog.getByLabel("Payer’s email").fill("helen");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByLabel("Payer’s email")).toHaveAccessibleDescription(/Enter a valid email/);
  await dialog.getByLabel("Payer’s email").fill("helen@example.com");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("region", { name: "About the student" })).toContainText("mia@example.com");
  await expect(page.getByRole("region", { name: "About the student" })).toContainText("$25.50");
  await expect(page.getByRole("region", { name: "Parent or payer" })).toContainText("helen@example.com");

  await card(page).getByRole("link", { name: "Notes" }).click();
  await expect(page.getByText("The student does not see these notes")).toBeVisible();
  await page.getByLabel("Notes about the student").fill("Loves films. Repeat the past tense.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Notes saved")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("notes.png"), fullPage: true });

  await page.reload();
  await expect(page.getByLabel("Notes about the student")).toHaveValue("Loves films. Repeat the past tense.");
  await expect(page.getByRole("heading", { level: 1, name: "Mia Novak" })).toBeVisible();
});

test("the list is searched by name and filtered, and an empty result can be reset", async ({ page }, testInfo) => {
  await signUp(page);
  await createByApi(page, { name: "Mia Novak", subject: "English" });
  await createByApi(page, { name: "Leo Brown", subject: "Maths" });
  await createByApi(page, { name: "Sofia Ivanova", subject: "English" });
  await page.goto("/students");
  const students = page.getByRole("main").getByRole("listitem");
  await expect(students).toHaveCount(3);
  await page.screenshot({ path: testInfo.outputPath("list.png"), fullPage: true });

  await page.getByRole("combobox", { name: "Subject" }).click();
  await page.getByRole("option", { name: "English" }).click();
  await expect(students).toHaveCount(2);
  await page.getByRole("searchbox", { name: "Search by name" }).fill("sof");
  await expect(students).toHaveCount(1);
  await expect(students).toContainText("Sofia Ivanova");

  await page.getByRole("searchbox", { name: "Search by name" }).fill("nobody");
  await expect(page.getByText("No matching students")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("not-found.png"), fullPage: true });
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(students).toHaveCount(3);
});

test("another tutor cannot open the card by its address", async ({ page, browser }) => {
  await signUp(page);
  const id = await createByApi(page, { name: "Mia Novak" });

  const stranger = await (await browser.newContext()).newPage();
  await signUp(stranger, "James Miller");
  await stranger.goto(`/students/${id}/notes`);

  await expect(stranger.getByRole("alert").filter({ hasText: "We couldn’t find this student" })).toBeVisible();
  await expect(stranger.getByText("Mia Novak")).toBeHidden();
  await stranger.context().close();
});

test.describe("on a phone in Russian", () => {
  test.use({ locale: "ru-RU", viewport: { width: 390, height: 844 } });

  test("a student is added and shown", async ({ page }, testInfo) => {
    await page.goto("/sign-up");
    await waitForForm(page);
    await page.getByLabel("Имя").fill("Анна Петрова");
    await page.getByLabel("Email").fill(`anna-${Date.now()}@example.com`);
    await page.getByLabel("Пароль", { exact: true }).fill("correct-horse-battery");
    await page.getByRole("button", { name: "Зарегистрироваться" }).click();
    await expect(page).toHaveURL("/dashboard");

    await page.goto("/students");
    await page.getByRole("button", { name: "Добавить ученика", exact: true }).click();
    await page.getByLabel("Имя", { exact: true }).fill("Мия Новак");
    await page.screenshot({ path: testInfo.outputPath("create-ru.png") });
    await page.getByRole("button", { name: "Добавить", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Мия Новак" })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("card-ru.png"), fullPage: true });
    await page.goto("/students");
    await expect(page.getByRole("main").getByRole("listitem")).toContainText("Мия Новак");
    await page.screenshot({ path: testInfo.outputPath("list-ru.png"), fullPage: true });
  });
});
