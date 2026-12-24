import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events.owned";

test("the local Google page asks for consent and answers the app", async ({ page, baseURL }, testInfo) => {
  const email = `ada-${randomUUID()}@example.com`;
  const redirectUri = `${baseURL}/sign-in`;
  const request = new URLSearchParams({ redirect_uri: redirectUri, state: "s&1", scope: CALENDAR_SCOPE });

  await page.goto(`/dev/google?${request}`);
  await page.getByLabel("Email").fill(email);
  await page.screenshot({ path: testInfo.outputPath("google-consent.png"), fullPage: true });
  await page.getByRole("button", { name: "Allow" }).click();

  await expect(page).toHaveURL(/\/sign-in\?/);
  const answer = new URL(page.url()).searchParams;
  expect(answer.get("state")).toBe("s&1");
  expect(answer.get("code")).toBeTruthy();

  await page.goto(`/dev/google?${request}`);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/error=access_denied/);

  await page.goto("/dev/google");
  await expect(page.getByRole("heading", { name: "Local Google calendars" })).toBeVisible();
});
