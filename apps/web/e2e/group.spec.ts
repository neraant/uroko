import { expect, type Page, test } from "@playwright/test";
import { signUp } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const main = (page: Page) => page.getByRole("main");
const dialog = (page: Page) => page.getByRole("dialog");

async function createStudent(page: Page, name: string, currency: string): Promise<string> {
  const response = await page.request.post("/api/v1/students", { data: { name, currency } });
  expect(response.status()).toBe(201);
  const { id } = (await response.json()) as { id: string };
  return id;
}

async function openMemberAction(page: Page, name: string, action: string): Promise<void> {
  await page.getByRole("button", { name: `Actions for ${name}` }).click();
  await page.getByRole("menuitem", { name: action }).click();
}

test("a tutor creates a group, sets a personal price and changes the members", async ({ page }, testInfo) => {
  await signUp(page);
  await createStudent(page, "Leo Brown", "EUR");
  await createStudent(page, "Mia Novak", "EUR");
  await createStudent(page, "Ola Nowak", "PLN");
  await page.goto("/groups");
  await expect(page.getByText("No groups yet")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("empty.png"), fullPage: true });

  await page.getByRole("button", { name: "New group" }).click();
  await dialog(page).getByLabel("Name", { exact: true }).fill("English A2");
  await dialog(page).getByLabel("Subject").fill("English");
  await dialog(page).getByLabel("Currency").click();
  await page.getByRole("option", { name: /EUR/ }).click();
  await dialog(page).getByLabel("Lesson price per student").fill("15");
  const students = dialog(page).getByRole("combobox", { name: "Students" });
  for (const name of ["Leo Brown", "Ola Nowak"]) {
    await students.fill(name);
    await page.getByRole("option", { name }).click();
  }
  await page.keyboard.press("Tab");
  await dialog(page).getByRole("button", { name: "Create group" }).click();
  await expect(dialog(page).getByLabel("Price for Ola Nowak")).toHaveAccessibleDescription(/Fill in this field/);
  await page.screenshot({ path: testInfo.outputPath("create.png") });
  await dialog(page).getByLabel("Price for Ola Nowak").fill("60");
  await dialog(page).getByRole("button", { name: "Create group" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "English A2" })).toBeVisible();
  const members = main(page).getByRole("listitem");
  await expect(members).toHaveText([/Leo Brown.*€15/, /Ola Nowak.*PLN\s60|Ola Nowak.*zł\s?60/]);

  await openMemberAction(page, "Leo Brown", "Change price");
  await dialog(page).getByLabel("Personal price").fill("12,50");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(members.first()).toContainText("€12.50");

  await page.getByRole("button", { name: "Add student" }).click();
  await dialog(page).getByRole("combobox", { name: "Student" }).fill("Mia");
  await page.getByRole("option", { name: "Mia Novak" }).click();
  await page.screenshot({ path: testInfo.outputPath("add-student.png") });
  await dialog(page).getByRole("button", { name: "Add student" }).click();
  await expect(members).toHaveCount(3);
  await page.screenshot({ path: testInfo.outputPath("card.png"), fullPage: true });

  await openMemberAction(page, "Ola Nowak", "Remove from group");
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("remove.png") });
  await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
  await expect(members).toHaveCount(2);

  await page.reload();
  await expect(members).toHaveText([/Leo Brown.*€12\.50/, /Mia Novak.*€15/]);

  await page.goto("/groups");
  await expect(members).toContainText(["2 students"]);
  await page.screenshot({ path: testInfo.outputPath("list.png"), fullPage: true });

  await page.goto("/students");
  await expect(members).toHaveCount(3);
  await page.getByRole("combobox", { name: "Group" }).click();
  await page.getByRole("option", { name: "English A2" }).click();
  await expect(members).toHaveCount(2);
  await expect(main(page).getByText("Ola Nowak")).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath("student-filter.png"), fullPage: true });
});

test("a tenth student cannot join a group with an upcoming call", async ({ page }, testInfo) => {
  await signUp(page);
  const names = Array.from({ length: 9 }, (_, index) => `Student ${index + 1}`);
  const ids = await Promise.all(names.map((name) => createStudent(page, name, "EUR")));
  await createStudent(page, "Mia Novak", "EUR");
  const members = ids.map((studentId) => ({ studentId, lessonPrice: null }));
  const group = await page.request.post("/api/v1/groups", {
    data: { name: "Speaking club", subject: null, lessonPrice: 1500, currency: "EUR", members },
  });
  expect(group.status()).toBe(201);
  const { id } = (await group.json()) as { id: string };
  const startsAt = new Date(Date.now() + 86_400_000).toISOString();
  const lesson = await page.request.post("/api/v1/lessons", {
    data: { studentId: null, groupId: id, startsAt, durationMinutes: 60, price: 1500, format: "uroko" },
  });
  expect(lesson.status()).toBe(201);

  await page.goto(`/groups/${id}`);
  await page.getByRole("button", { name: "Add student" }).click();
  await dialog(page).getByRole("combobox", { name: "Student" }).fill("Mia");
  await page.getByRole("option", { name: "Mia Novak" }).click();
  await dialog(page).getByRole("button", { name: "Add student" }).click();

  await expect(dialog(page).getByRole("alert")).toContainText("a call fits up to 9 students");
  await page.screenshot({ path: testInfo.outputPath("call-full.png") });
  await page.reload();
  await expect(main(page).getByRole("listitem")).toHaveCount(9);
  await page.getByRole("link", { name: "New lesson" }).click();
  await expect(page.getByRole("combobox", { name: /student or group/i })).toHaveValue("Speaking club");
});

test("another tutor cannot open the group by its address", async ({ page, browser }) => {
  await signUp(page);
  const response = await page.request.post("/api/v1/groups", {
    data: { name: "Private club", subject: null, lessonPrice: 1500, currency: "EUR", members: [] },
  });
  expect(response.status()).toBe(201);
  const { id } = (await response.json()) as { id: string };

  const stranger = await (await browser.newContext()).newPage();
  await signUp(stranger, "James Miller");
  await stranger.goto(`/groups/${id}`);

  await expect(stranger.getByRole("alert").filter({ hasText: "This group no longer exists" })).toBeVisible();
  await expect(stranger.getByText("Private club")).toBeHidden();
  await stranger.context().close();
});

test("a tutor opens a group on a phone in Russian", async ({ page }, testInfo) => {
  await signUp(page);
  await createStudent(page, "Мия Новак", "RUB");
  await page.setViewportSize({ width: 390, height: 844 });
  const saved = await page.request.patch("/api/v1/profile", { data: { locale: "ru" } });
  expect(saved.status()).toBe(200);
  await page.goto("/groups");
  await page.getByRole("button", { name: "Новая группа" }).click();
  await dialog(page).getByLabel("Название").fill("Английский A2");
  await dialog(page).getByLabel("Цена урока для одного ученика").fill("1500,5");
  await dialog(page).getByRole("combobox", { name: "Ученики" }).fill("Мия");
  await page.getByRole("option", { name: "Мия Новак" }).click();
  await page.keyboard.press("Tab");
  await page.screenshot({ path: testInfo.outputPath("create-ru.png") });
  await dialog(page).getByRole("button", { name: "Создать группу" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Английский A2" })).toBeVisible();
  await expect(main(page).getByRole("listitem")).toContainText(/1\s500,50\s₽/);
  await page.screenshot({ path: testInfo.outputPath("card-ru.png"), fullPage: true });
  await page.getByRole("button", { name: "Действия: Мия Новак" }).click();
  await page.getByRole("menuitem", { name: "Убрать из группы" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("remove-ru.png") });
});
