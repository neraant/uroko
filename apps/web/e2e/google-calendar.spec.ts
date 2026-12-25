import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { signUp } from "./helpers";

async function allowAccess(page: Page, email: string): Promise<void> {
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Allow" }).click();
  await expect(page).toHaveURL(/\/settings\/google/);
}

test("a tutor connects Google Calendar, reconnects after losing access and disconnects", async ({ page }, testInfo) => {
  const googleEmail = `ada-${randomUUID()}@gmail.example`;
  const screenshot = (name: string) => page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
  await signUp(page);

  await page.goto("/settings/google");
  const connect = page.getByRole("button", { name: "Connect Google Calendar" });
  await expect(connect).toBeVisible();
  await screenshot("not-connected");
  await connect.click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("You didn’t allow access")).toBeVisible();
  await screenshot("denied");

  await connect.click();
  await allowAccess(page, googleEmail);
  const calendar = page.getByRole("combobox", { name: "Calendar for lessons" });
  await expect(calendar).toContainText("Main");
  await calendar.click();
  await page.getByRole("option", { name: "Lessons" }).click();
  await expect(page.getByText("Calendar changed")).toBeVisible();
  await page.reload();
  await expect(calendar).toContainText("Lessons");
  await screenshot("connected");

  await page.request.post("/dev/google", { form: { action: "revoke", email: googleEmail } });
  await page.reload();
  await expect(page.getByRole("button", { name: "Reconnect" })).toBeVisible();
  await screenshot("access-lost");
  await page.goto("/calendar");
  await expect(page.getByText("Reconnect Google Calendar")).toBeVisible();
  await screenshot("banner");
  await page.getByRole("link", { name: "Reconnect" }).click();
  await page.getByRole("button", { name: "Reconnect" }).click();
  await allowAccess(page, googleEmail);
  await expect(calendar).toContainText("Lessons");

  await page.getByRole("button", { name: "Disconnect" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog.getByText("Lessons that are already there will stay")).toBeVisible();
  await expect(dialog).toHaveCSS("opacity", "1");
  await screenshot("disconnect");
  await dialog.getByRole("button", { name: "Disconnect" }).click();
  await expect(connect).toBeVisible();
});
