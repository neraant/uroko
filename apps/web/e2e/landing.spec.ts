import { expect, type Page, test } from "@playwright/test";
import { signUp } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const PHONE = { width: 390, height: 844 };

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe("a visitor with a Russian browser", () => {
  test.use({ locale: "ru-RU" });

  test("lands on the Russian page, switches the language and signs up in it", async ({ page }, testInfo) => {
    await page.goto("/");
    await expect(page).toHaveURL("/ru");
    await expect(page.locator("html")).toHaveAttribute("lang", "ru");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Вы учите");
    await expect(page.getByRole("link", { name: "Начать" })).toHaveCount(2);
    await expect(page.getByRole("main")).not.toContainText(/запис|пакет|пометк/i);
    await page.screenshot({ path: testInfo.outputPath("landing-ru.png"), fullPage: true });

    await page.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL("/en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("You teach");
    await expect(page.getByRole("main")).not.toContainText(/record|package|notes right on/i);
    await page.screenshot({ path: testInfo.outputPath("landing-en.png"), fullPage: true });

    await page.getByRole("link", { name: "Get started" }).first().click();
    await expect(page).toHaveURL("/sign-up");
    await expect(page.getByRole("heading", { name: "Sign up" })).toBeVisible();
  });
});

test("on a phone the page fits, answers a question and keeps Sign in on the screen", async ({ page }, testInfo) => {
  await page.setViewportSize(PHONE);
  await page.goto("/en");
  await expectNoSidewaysScroll(page);
  await page.screenshot({ path: testInfo.outputPath("phone.png") });

  await page.getByText("Can I teach groups?").click();
  await expect(page.getByText("up to 10 people")).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath("phone-faq.png") });

  for (const [link, path] of [
    ["Privacy policy", "/en/privacy"],
    ["Terms of use", "/en/terms"],
    ["Contacts", "/en/contacts"],
  ] as const) {
    await page.getByRole("contentinfo").getByRole("link", { name: link }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1, name: link })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await page.screenshot({ path: testInfo.outputPath(`${path.split("/")[2]}.png`) });
  }
  await expect(page.getByRole("link", { name: "support@example.com" })).toHaveAttribute(
    "href",
    "mailto:support@example.com",
  );

  await page.getByRole("link", { name: "Русский" }).click();
  await expect(page).toHaveURL("/ru/contacts");
  await expect(page.getByRole("heading", { level: 1, name: "Контакты" })).toBeVisible();
});

test("Sign in leads a signed-in user to the dashboard", async ({ page }) => {
  await signUp(page);
  await page.goto("/en");
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/dashboard");
});

test("search engines and social networks get a title, a description, an image and both languages", async ({
  page,
  baseURL,
}) => {
  await page.goto("/ru");
  await expect(page).toHaveTitle("Uroko: рабочее место репетитора");
  await expect(page.locator("meta[name=description]")).toHaveAttribute("content", /репетиторов/);
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", `${baseURL}/ru`);
  await expect(page.locator("link[hreflang=en]")).toHaveAttribute("href", `${baseURL}/en`);

  const image = await page.locator("meta[property='og:image']").getAttribute("content");
  const response = await page.request.get(image ?? "");
  expect(response.headers()["content-type"]).toBe("image/png");

  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${baseURL}/ru/privacy</loc>`);
  const robots = await (await page.request.get("/robots.txt")).text();
  expect(robots).toContain(`Sitemap: ${baseURL}/sitemap.xml`);
});
