import { expect, test } from "@playwright/test";
import { signIn, signOut, signUp, waitForForm } from "./helpers";

type ProfileType = { name: string; locale: string; timeZone: string };

test.describe("a tutor in Warsaw", () => {
  test.use({ timezoneId: "Europe/Warsaw" });

  test("changes the profile, and the language stays after the next sign-in", async ({ page }, testInfo) => {
    const { email } = await signUp(page);
    const readProfile = async () => (await (await page.request.get("/api/v1/profile")).json()) as ProfileType;
    await expect.poll(async () => (await readProfile()).timeZone).toBe("Europe/Warsaw");

    await page.goto("/settings/profile");
    await expect(page.getByLabel("Time zone")).toHaveValue(/^Europe\/Warsaw \(GMT\+\d, Poland Time\)$/);
    await page.screenshot({ path: testInfo.outputPath("profile-en.png"), fullPage: true });

    await page.getByLabel("Name").fill("");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByLabel("Name")).toHaveAccessibleDescription("Fill in this field");

    await page.getByLabel("Name").fill("Grace Hopper");
    await page.getByLabel("Time zone").fill("Minsk");
    await page.getByRole("option", { name: /Europe\/Minsk/ }).click();
    await page.getByLabel("Language").click();
    await page.getByRole("option", { name: "Русский" }).click();
    await page.getByRole("button", { name: "Save" }).click();

    await expect(page.getByRole("heading", { name: "Настройки" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Grace Hopper" })).toBeVisible();
    await expect(page.getByLabel("Часовой пояс")).toHaveValue("Europe/Minsk (GMT+3, Беларусь)");
    await expect(page.getByText("Ваше устройство в другом часовом поясе")).toBeVisible();
    expect(await readProfile()).toMatchObject({ name: "Grace Hopper", locale: "ru", timeZone: "Europe/Minsk" });
    await page.screenshot({ path: testInfo.outputPath("profile-ru.png"), fullPage: true });

    await page.getByLabel("Имя").fill("Grace");
    await page.getByRole("button", { name: "Перейти на время устройства" }).click();
    await expect(page.getByText("Ваше устройство в другом часовом поясе")).toBeHidden();
    await expect(page.getByLabel("Часовой пояс")).toHaveValue(/^Europe\/Warsaw/);
    await expect(page.getByLabel("Имя")).toHaveValue("Grace");

    await page.getByRole("button", { name: "Grace Hopper" }).click();
    await page.getByRole("menuitemradio", { name: "English" }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    await signOut(page, "Grace Hopper");

    await waitForForm(page);
    await page.getByRole("button", { name: "Русский" }).click();
    await expect(page.getByRole("heading", { name: "Вход" })).toBeVisible();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Пароль", { exact: true }).fill("correct-horse-battery");
    await page.getByRole("button", { name: "Войти" }).click();
    await expect(page.getByRole("link", { name: "Настройки" })).toBeVisible();
    await expect.poll(async () => (await readProfile()).locale).toBe("ru");
  });

  test("keeps the saved time zone on another device when asked to", async ({ page, browser }) => {
    const { name, email } = await signUp(page);
    await expect
      .poll(async () => ((await (await page.request.get("/api/v1/profile")).json()) as ProfileType).timeZone)
      .toBe("Europe/Warsaw");

    const laptop = await browser.newPage({ timezoneId: "Asia/Tokyo" });
    await signIn(laptop, email);
    await expect(laptop.getByText("Uroko shows times in Europe/Warsaw")).toBeVisible();
    await laptop.getByRole("button", { name: "Keep as is" }).click();
    const profileLoaded = laptop.waitForResponse((response) => response.url().includes("/profile/get"));
    await laptop.reload();
    await profileLoaded;

    await expect(laptop.getByRole("button", { name })).toBeVisible();
    await expect(laptop.getByText("Uroko shows times in Europe/Warsaw")).toBeHidden();
    await laptop.close();
  });
});

test("a tutor sets the defaults for new lessons", async ({ page }, testInfo) => {
  await signUp(page);
  await page.goto("/settings/teaching");
  await waitForForm(page);
  await expect(page.getByLabel("Lesson duration")).toHaveValue("60");

  await page.getByLabel("Lesson duration").fill("3");
  await page.getByLabel("Lesson price").fill("1,500");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByLabel("Currency")).toHaveAccessibleDescription("Fill in this field");
  await expect(page.getByLabel("Lesson duration")).toHaveAccessibleDescription(/Check this value/);
  await expect(page.getByLabel("Lesson price")).toHaveAccessibleDescription(/Check this value/);
  await page.screenshot({ path: testInfo.outputPath("teaching-errors.png"), fullPage: true });

  await page.getByLabel("Currency").click();
  await page.getByRole("option", { name: "PLN, Polish Zloty" }).click();
  await page.getByLabel("Lesson duration").fill("45");
  await page.getByLabel("Lesson price").fill("120,50");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("teaching.png"), fullPage: true });

  await page.reload();
  await expect(page.getByLabel("Lesson price")).toHaveValue("120.50");
  const saved = await page.request.get("/api/v1/profile/teaching");
  expect(await saved.json()).toEqual({ currency: "PLN", lessonDurationMinutes: 45, lessonPrice: 120_50 });
});

test("a form saved without internet says so and keeps what was typed", async ({ page, context }, testInfo) => {
  await signUp(page);
  await page.goto("/settings/profile");
  await page.getByLabel("Name").fill("Grace Hopper");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByText("No connection. Check your internet and try again.")).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Grace Hopper");
  await page.screenshot({ path: testInfo.outputPath("offline.png") });

  await context.setOffline(false);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("button", { name: "Grace Hopper" })).toBeVisible();
});
