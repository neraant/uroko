import { randomUUID } from "node:crypto";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { fillSignIn, PASSWORD, signUp, waitForForm, waitForMail } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const PHONE = { width: 390, height: 844 };

async function openNewCard(page: Page, email?: string): Promise<string> {
  const response = await page.request.post("/api/v1/students", { data: { name: "Sam Reed", email } });
  expect(response.status()).toBe(201);
  const { id } = (await response.json()) as { id: string };
  await page.goto(`/students/${id}/lessons`);
  await expect(page.getByText("Not invited")).toBeVisible();
  return id;
}

async function openAsGuest(browser: Browser, url: string): Promise<Page> {
  const context = await browser.newContext({ viewport: PHONE, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(url);
  return page;
}

test("a student signs up by an emailed invitation, connects to the tutor and is disconnected", async ({
  page,
  browser,
}, testInfo) => {
  const shot = (target: Page, name: string) =>
    target.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
  const email = `sam-${randomUUID()}@example.com`;
  await signUp(page);
  await openNewCard(page, email);
  await shot(page, "not-invited");
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByText(`The invitation was sent to ${email}`)).toBeVisible();
  await shot(page, "invited");

  const { link } = await waitForMail(page, { to: email, subject: "Ada Lovelace invites you to Uroko" });
  expect(link).toBe(await page.getByLabel("Invitation link").inputValue());

  const student = await openAsGuest(browser, link);
  await expect(student.getByRole("heading", { name: "Ada Lovelace invites you to Uroko" })).toBeVisible();
  await waitForForm(student);
  await shot(student, "invitation");
  await expect(student.getByLabel("Email")).toHaveValue(email);
  await student.getByLabel("Name").fill("Sam Reed");
  await student.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await student.getByRole("button", { name: "Sign up" }).click();
  await expect(student.getByRole("heading", { name: "Check your email" })).toBeVisible();

  const confirmation = await waitForMail(page, { to: email, subject: "Confirm your email" });
  await student.goto(confirmation.link);
  await expect(student.getByText("Your email is confirmed.")).toBeVisible();
  await fillSignIn(student, email);
  await expect(student.getByText(`You’re signed in as ${email}.`)).toBeVisible();
  await shot(student, "accept");
  await student.getByRole("button", { name: "Accept invitation" }).click();
  await expect(student).toHaveURL("/dashboard");

  await page.reload();
  await expect(page.getByText("Connected", { exact: true })).toBeVisible();
  await expect(page.getByText(`The student signs in as ${email}.`)).toBeVisible();
  await shot(page, "connected");
  await page.getByRole("button", { name: "Disconnect", exact: true }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog.getByRole("heading", { name: "Disconnect this student?" })).toBeVisible();
  await shot(page, "disconnect");
  await dialog.getByRole("button", { name: "Disconnect", exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(page.getByText("The student is disconnected")).toBeVisible();
  await shot(page, "disconnected");

  await student.goto(link);
  await expect(student.getByText("This invitation was already used or cancelled.")).toBeVisible();
  await shot(student, "used");
  await student.context().close();
});

test("a tutor copies a link instead, cannot accept it, and a cancelled link stops working", async ({
  page,
  browser,
}, testInfo) => {
  await signUp(page);
  await openNewCard(page);
  await page.getByRole("button", { name: "Get a link" }).click();
  const cardUrl = page.url();
  const link = await page.getByLabel("Invitation link").inputValue();
  await page.screenshot({ path: testInfo.outputPath("link.png"), fullPage: true });

  await page.goto(link);
  await expect(page.getByRole("heading", { name: "You need a student account" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("tutor.png"), fullPage: true });

  const guest = await openAsGuest(browser, link);
  await guest.context().addCookies([{ name: "uroko_locale", value: "ru", url: link }]);
  await guest.reload();
  await expect(guest.getByRole("heading", { name: /Ada Lovelace/ })).toBeVisible();
  await guest.screenshot({ path: testInfo.outputPath("invitation-ru.png"), fullPage: true });
  await guest.context().clearCookies();

  await page.goto(cardUrl);
  await page.getByRole("button", { name: "Cancel invitation" }).click();
  await expect(page.getByText("Not invited")).toBeVisible();
  await guest.reload();
  await expect(guest.getByText("This invitation was already used or cancelled.")).toBeVisible();
  await guest.context().close();
});
