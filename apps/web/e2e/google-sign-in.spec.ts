import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { createUser, signOut, signUp, waitForForm } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const PHONE = { width: 390, height: 844 };

async function openGoogle(page: Page): Promise<void> {
  await waitForForm(page);
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page.getByRole("heading", { name: "Local Google sign-in" })).toBeVisible();
}

async function continueWithGoogle(page: Page, email: string): Promise<void> {
  await openGoogle(page);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Allow" }).click();
}

test("a new tutor signs up with Google, lands on the wanted page and signs in again", async ({ page }, testInfo) => {
  const name = `ada-${randomUUID()}`;
  const email = `${name}@example.com`;
  await page.goto("/students?view=archive");
  await page.getByRole("link", { name: "Sign up" }).click();
  await expect(page).toHaveURL(/\/sign-up/);
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await waitForForm(page);
  await page.screenshot({ path: testInfo.outputPath("sign-up.png"), fullPage: true });
  await continueWithGoogle(page, email);
  await expect(page).toHaveURL("/students?view=archive");
  await expect(page.getByText("No students yet")).toBeVisible();

  const me = await page.request.get("/api/v1/auth/me");
  expect(await me.json()).toMatchObject({ actor: { email, role: "tutor" } });

  await signOut(page, name);
  await continueWithGoogle(page, email);
  await expect(page).toHaveURL("/dashboard");
  await expect(page.getByRole("button", { name })).toBeVisible();
});

test("a cancelled or refused sign-in explains itself and can be repeated", async ({ page }, testInfo) => {
  await page.goto("/sign-in?next=%2Fcalendar");
  await waitForForm(page);
  await page.route("**/api/auth/sign-in/social", (route) => route.abort());
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "No connection" })).toBeVisible();
  await page.unroute("**/api/auth/sign-in/social");

  await openGoogle(page);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "You cancelled signing in with Google." })).toBeVisible();
  await expect(page.getByText("This link no longer works")).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath("cancelled.png"), fullPage: true });

  const admin = await createUser("admin", "Root");
  await continueWithGoogle(page, admin.email);
  await expect(page.getByRole("alert").filter({ hasText: "An administrator signs in with" })).toBeVisible();

  await continueWithGoogle(page, `ada-${randomUUID()}@example.com`);
  await expect(page).toHaveURL(/\/calendar\?view=/);
});

test("Google never leads to another site", async ({ page, baseURL }) => {
  const response = await page.request.post("/api/auth/sign-in/social", {
    headers: { origin: baseURL ?? "" },
    data: { provider: "google", callbackURL: "https://example.org/" },
  });

  expect(response.status()).toBe(403);
});

test("an invited student signs up with Google and connects to the tutor", async ({ page, browser }, testInfo) => {
  await signUp(page);
  const created = await page.request.post("/api/v1/students", { data: { name: "Sam Reed" } });
  const { id } = (await created.json()) as { id: string };
  await page.goto(`/students/${id}/lessons`);
  await page.getByRole("button", { name: "Get a link" }).click();
  const link = await page.getByLabel("Invitation link").inputValue();

  const context = await browser.newContext({ viewport: PHONE, reducedMotion: "reduce" });
  const student = await context.newPage();
  const email = `sam-${randomUUID()}@example.com`;
  await student.goto(link);
  await expect(student.getByRole("heading", { name: "Ada Lovelace invites you to Uroko" })).toBeVisible();
  await waitForForm(student);
  await student.screenshot({ path: testInfo.outputPath("invitation-phone.png"), fullPage: true });
  await continueWithGoogle(student, email);
  await expect(student.getByText(`You’re signed in as ${email}.`)).toBeVisible();
  await student.getByRole("button", { name: "Accept invitation" }).click();
  await expect(student).toHaveURL("/dashboard");

  await page.reload();
  await expect(page.getByText(`The student signs in as ${email}.`)).toBeVisible();
  await context.close();
});

test("the Google button and its errors are in Russian too", async ({ page, baseURL }, testInfo) => {
  await page.context().addCookies([{ name: "uroko_locale", value: "ru", url: baseURL ?? "" }]);
  await page.setViewportSize(PHONE);
  await page.goto("/sign-in?provider=google&error=access_denied");

  await expect(page.getByRole("button", { name: "Продолжить с Google" })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "Вы отменили вход через Google." })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("sign-in-phone-russian.png"), fullPage: true });
});
