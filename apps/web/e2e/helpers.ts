import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

export const PASSWORD = "correct-horse-battery";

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

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name })).toBeVisible();
  return { name, email };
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
