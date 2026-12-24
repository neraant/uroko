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
