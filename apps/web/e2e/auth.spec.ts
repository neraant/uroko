import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { fillSignUp, PASSWORD, signIn, signOut, signUp, waitForForm } from "./helpers";

test("a new user signs up, signs out and signs in again", async ({ page }) => {
  await page.goto("/sign-up");
  await expect(page).toHaveTitle("Sign up | Uroko");

  const { name, email } = await signUp(page);
  await expect(page).toHaveTitle("Dashboard | Uroko");

  await signOut(page, name);
  await expect(page).toHaveTitle("Sign in | Uroko");

  await signIn(page, email);
  await expect(page).toHaveURL("/dashboard");
  await expect(page.getByRole("button", { name })).toBeVisible();
});

test("an anonymous visitor is sent to sign in, and wrong credentials show an error", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL("/sign-in");
  await waitForForm(page);

  await page.getByLabel("Email").fill(`nobody-${randomUUID()}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Wrong email or password.")).toBeVisible();
  await expect(page).toHaveURL("/sign-in");
});

test("sign-in submitted before hydration keeps the password out of the URL", async ({ page }) => {
  await page.route("**/_next/static/**/*.js*", (route) => route.abort());
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);

  const submitted = page.waitForRequest((request) => request.isNavigationRequest());
  await page.locator("button[type=submit]").click();

  expect((await submitted).method()).toBe("POST");
  await page.waitForLoadState();
  expect(page.url()).not.toContain(PASSWORD);
});

test("after sign-out neither Back nor the next user shows the previous user", async ({ page }) => {
  const first = await signUp(page, "Ada Lovelace");
  await page.evaluate(() => window.history.pushState(null, "", "/dashboard?second-entry"));
  await signOut(page, first.name);

  await page.goBack();
  await expect(page).toHaveURL("/sign-in");
  await expect(page.getByText(first.name)).toBeHidden();

  await page.getByRole("link", { name: "Sign up" }).click();
  const second = await fillSignUp(page, "Grace Hopper");
  await expect(page.getByText(second.name)).toBeVisible();
  await expect(page.getByText(first.name)).toBeHidden();
});

test("an expired session sends the user to sign in", async ({ page, context }) => {
  await page.clock.install();
  await signUp(page);
  // TEMPLATE-EXAMPLE: use the first real page that loads data.
  await page.goto("/examples");
  await expect(page.getByText("No examples yet")).toBeVisible();

  const cookies = await context.cookies();
  const response = await page.request.post("/api/auth/sign-out", { headers: { origin: new URL(page.url()).origin } });
  expect(response.ok()).toBe(true);
  await context.addCookies(cookies);

  await page.clock.fastForward("01:00");
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));

  await expect(page).toHaveURL("/sign-in");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});

test("a lost connection during sign-up explains itself and keeps the form", async ({ page }) => {
  await page.goto("/sign-up");
  await waitForForm(page);
  await page.route("**/api/auth/**", (route) => route.abort());
  await page.getByLabel("Name").fill("Ada Lovelace");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign up" }).click();

  await expect(page.getByRole("alert").filter({ hasText: "No connection" })).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Ada Lovelace");
  await expect(page.getByLabel("Email")).toHaveValue("ada@example.com");
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue(PASSWORD);
});

test("a tutor cannot open a workspace by its ID", async ({ page }) => {
  await signUp(page);
  const own = await page.request.get("/api/v1/auth/me");
  const { workspace } = (await own.json()) as { workspace: { userId: string; role: string } };
  expect(workspace.role).toBe("tutor");

  const response = await page.request.get("/api/v1/examples", { headers: { "x-uroko-workspace": workspace.userId } });

  expect(response.status()).toBe(403);
});
