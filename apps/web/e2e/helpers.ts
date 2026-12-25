import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { createDatabase, type DatabaseType } from "@workspace/database/client";
import { accountTable, userTable } from "@workspace/database/schema/auth.schema";
import { getTestDatabaseUrl } from "@workspace/database/testing";
import { hashPassword } from "better-auth/crypto";

export const PASSWORD = "correct-horse-battery";

const LANGUAGE_NAME = { en: "English", ru: "Русский" } as const;

type LanguageType = keyof typeof LANGUAGE_NAME;

export async function changeLanguage(page: Page, userName: string, locale: LanguageType): Promise<void> {
  await page.getByRole("button", { name: userName }).click();
  await page.getByRole("menuitemradio", { name: LANGUAGE_NAME[locale] }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
}

// Hydration clears what was typed before it.
export async function waitForForm(page: Page): Promise<void> {
  await page.waitForFunction(() => Object.keys(document.forms[0] ?? {}).some((key) => key.startsWith("__react")));
}

export async function signUp(page: Page, name = "Ada Lovelace") {
  await page.goto("/sign-up");
  await waitForForm(page);
  return fillSignUp(page, name);
}

export async function fillSignUp(page: Page, name: string) {
  const email = `ada-${randomUUID()}@example.com`;

  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

  const { link } = await waitForMail(page, { to: email, subject: "Confirm your email" });
  await page.goto(link);
  await expect(page.getByText("Your email is confirmed.")).toBeVisible();
  await fillSignIn(page, email);

  await page.waitForURL("/dashboard");
  await expect(page.getByRole("button", { name })).toBeVisible();
  return { name, email };
}

export async function signIn(page: Page, email: string): Promise<void> {
  await page.goto("/sign-in");
  await fillSignIn(page, email);
}

export async function fillSignIn(page: Page, email: string, password = PASSWORD): Promise<void> {
  await waitForForm(page);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function signOut(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/sign-in");
}

type MailFilterType = { to: string; subject: string; afterId?: string };

export async function waitForMail(page: Page, { to, subject, afterId }: MailFilterType) {
  let mail = { id: "", subject: "", text: "" };
  await expect(async () => {
    const response = await page.request.get("/api/dev-mail", { params: { to } });
    const newestFirst = (await response.json()) as (typeof mail)[];
    const newest = newestFirst.find((candidate) => candidate.subject === subject);
    expect(newest?.id ?? afterId).not.toBe(afterId);
    mail = newest ?? mail;
  }).toPass({ timeout: 15_000 });

  return { ...mail, link: /https?:\/\/\S+/.exec(mail.text)?.[0] ?? "" };
}

export async function withDatabase<T>(work: (db: DatabaseType) => Promise<T>): Promise<T> {
  const { db, close } = createDatabase(getTestDatabaseUrl("app_e2e"));
  try {
    return await work(db);
  } finally {
    await close();
  }
}

export async function createUser(role: "tutor" | "student" | "admin", name: string) {
  const id = randomUUID();
  const email = `${role}-${id}@example.com`;
  const password = await hashPassword(PASSWORD);
  await withDatabase(async (db) => {
    await db.insert(userTable).values({ id, name, email, role, emailVerified: true });
    await db.insert(accountTable).values({ id, accountId: id, providerId: "credential", userId: id, password });
  });
  return { id, email };
}
