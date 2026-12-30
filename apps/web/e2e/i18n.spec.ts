import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { PASSWORD, waitForForm, waitForMail } from "./helpers";

const DAY_MS = 86_400_000;

test.describe("a visitor with a Russian browser", () => {
  test.use({ locale: "ru-RU" });

  test("uses the app in Russian and switches to English without signing in again", async ({ page }, testInfo) => {
    await page.goto("/sign-up");
    await waitForForm(page);
    await expect(page).toHaveTitle("Регистрация | Uroko");
    await expect(page.locator("html")).toHaveAttribute("lang", "ru");

    await expect(page.getByRole("button", { name: "Показать пароль" })).toBeVisible();

    await page.getByLabel("Имя").fill("Ада Лавлейс");
    const email = `ada-${randomUUID()}@example.com`;
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Пароль", { exact: true }).fill("short");
    await page.getByRole("button", { name: "Зарегистрироваться" }).click();
    await expect(page.getByLabel("Пароль", { exact: true })).toHaveAccessibleDescription("Нужно не меньше 8 символов");
    await page.screenshot({ path: testInfo.outputPath("sign-up-ru.png"), fullPage: true });

    await page.getByLabel("Пароль", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Зарегистрироваться" }).click();
    await expect(page.getByRole("heading", { name: "Проверьте почту" })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("check-email-ru.png"), fullPage: true });

    const { link } = await waitForMail(page, { to: email, subject: "Подтвердите почту" });
    await page.goto(link);
    await waitForForm(page);
    await expect(page.getByText("Почта подтверждена.")).toBeVisible();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Пароль", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Войти" }).click();
    await expect(page).toHaveURL("/dashboard");
    await expect(page.getByRole("button", { name: "Ада Лавлейс" })).toBeVisible();

    const created = await page.request.post("/api/v1/students", { data: { name: "Мия Новак" } });
    expect(created.status()).toBe(201);
    const { id: studentId } = (await created.json()) as { id: string };
    const startsAt = new Date(Date.now() + 2 * DAY_MS);
    const lesson = { studentId, groupId: null, startsAt, durationMinutes: 60, price: 20_00, format: "in_person" };
    expect((await page.request.post("/api/v1/lessons", { data: lesson })).status()).toBe(201);
    await page.goto("/students");
    await expect(page.getByRole("main").getByRole("listitem")).toContainText(
      new Intl.DateTimeFormat("ru", { dateStyle: "medium", timeZone: "UTC" }).format(startsAt),
    );
    await page.getByRole("button", { name: "Добавить ученика", exact: true }).click();
    await page.getByRole("button", { name: "Добавить", exact: true }).click();
    await expect(page.getByLabel("Имя", { exact: true })).toHaveAccessibleDescription("Заполните это поле");
    await page.getByLabel("Имя", { exact: true }).fill("Лев Браун");
    await page.route("**/api/rpc/student/create", (route) => route.abort());
    await page.getByRole("button", { name: "Добавить", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Нет связи" })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("students-ru.png"), fullPage: true });

    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Ада Лавлейс" }).click();
    await page.screenshot({ path: testInfo.outputPath("account-menu-ru.png") });
    await page.getByRole("menuitemradio", { name: "English" }).click();
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Ада Лавлейс" })).toBeVisible();
    await expect(page).toHaveTitle("Dashboard | Uroko");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.screenshot({ path: testInfo.outputPath("dashboard-en.png"), fullPage: true });

    await page.reload();
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  });
});

test("switching the language on sign-in keeps what was typed", async ({ page }) => {
  await page.goto("/sign-in");
  await waitForForm(page);
  await page.getByLabel("Email").fill("ada@example.com");

  await page.getByRole("button", { name: "Русский" }).click();

  await expect(page.getByRole("heading", { name: "Вход" })).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue("ada@example.com");
});
