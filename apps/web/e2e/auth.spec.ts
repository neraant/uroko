import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { fillSignIn, fillSignUp, PASSWORD, signIn, signOut, signUp, waitForForm, waitForMail } from "./helpers";

const NEW_PASSWORD = "another-horse-battery";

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
  await expect(page).toHaveURL("/sign-in?next=%2Fdashboard");
  await waitForForm(page);

  await page.getByLabel("Email").fill(`nobody-${randomUUID()}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Wrong email or password.")).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL("/sign-in?next=%2Fdashboard");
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
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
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

  await expect(page).toHaveURL("/sign-in?next=%2Fexamples");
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

test("a new user confirms the email from the sign-in form and returns to the page they wanted", async ({
  page,
}, testInfo) => {
  const email = `ada-${randomUUID()}@example.com`;
  await page.goto("/students?view=archive");
  await expect(page).toHaveURL("/sign-in?next=%2Fstudents%3Fview%3Darchive");

  await page.getByRole("link", { name: "Sign up" }).click();
  await expect(page.getByRole("heading", { name: "Sign up" })).toBeVisible();
  await waitForForm(page);
  await page.getByLabel("Name").fill("Ada Lovelace");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("x".repeat(129));
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAccessibleDescription("Use at most 128 characters");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("check-email.png"), fullPage: true });
  const first = await waitForMail(page, { to: email, subject: "Confirm your email" });

  await page.goto("/sign-in?next=%2Fstudents%3Fview%3Darchive");
  await fillSignIn(page, email);
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  const second = await waitForMail(page, { to: email, subject: "Confirm your email", afterId: first.id });

  await page.goto(second.link);
  await expect(page.getByText("Your email is confirmed.")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("confirmed.png"), fullPage: true });
  await fillSignIn(page, email);
  await expect(page).toHaveURL("/students?view=archive");

  await page.goto("/sign-in?next=%2Fcalendar");
  await expect(page).toHaveURL("/calendar");
});

test("a forgotten password is reset by a link that works once", async ({ page }, testInfo) => {
  const { name, email } = await signUp(page);
  const signedInCookies = await page.context().cookies();
  await page.context().clearCookies();

  await page.goto("/calendar");
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(page.getByRole("heading", { name: "Forgot your password?" })).toBeVisible();
  await waitForForm(page);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(page.getByText(`If ${email} has an account`)).toBeVisible();
  const { link } = await waitForMail(page, { to: email, subject: "Reset your password" });

  await page.context().addCookies(signedInCookies);
  await page.goto(link);
  await waitForForm(page);
  await page.getByLabel("New password", { exact: true }).fill(NEW_PASSWORD);
  await page.screenshot({ path: testInfo.outputPath("reset-password.png"), fullPage: true });
  await page.getByRole("button", { name: "Save the password" }).click();
  await expect(page.getByText("Your password is changed.")).toBeVisible();
  await fillSignIn(page, email, NEW_PASSWORD);
  await expect(page).toHaveURL("/calendar");

  await signOut(page, name);
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "This link no longer works" })).toBeVisible();
  await page.getByRole("link", { name: "Get a new link" }).click();
  await expect(page).toHaveURL("/forgot-password?next=%2Fcalendar");
});

test("signing out on all devices ends the session in another browser", async ({ page, browser }, testInfo) => {
  const { name, email } = await signUp(page);
  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await signIn(otherPage, email);
  await expect(otherPage).toHaveURL("/dashboard");

  await page.goto("/settings/account");
  await page.getByRole("button", { name: "Sign out on all devices" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCSS("opacity", "1");
  await page.screenshot({ path: testInfo.outputPath("devices.png"), fullPage: true });
  await page.getByRole("button", { name: "Sign out everywhere" }).click();
  await expect(page).toHaveURL("/sign-in");

  await otherPage.reload();
  await expect(otherPage).toHaveURL("/sign-in?next=%2Fdashboard");
  await expect(otherPage.getByText(name)).toBeHidden();
  await otherContext.close();
});

test("too many attempts say when to try again", async ({ page }) => {
  await page.route("**/api/auth/sign-in/email", (route) =>
    route.fulfill({ status: 429, headers: { "x-retry-after": "840" }, json: { message: "Too many requests" } }),
  );
  await page.goto("/sign-in");
  await fillSignIn(page, "ada@example.com");

  await expect(page.getByRole("alert").filter({ hasText: "Try again in 14 minutes." })).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue("ada@example.com");
});
