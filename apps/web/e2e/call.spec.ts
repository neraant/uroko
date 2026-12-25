import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

const CALL_PAGE = "/lessons/any/call";

test.use({
  launchOptions: {
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH,
    args: ["--use-fake-device-for-media-stream"],
  },
});

test("a participant tests and chooses devices before joining", async ({ page, context }, testInfo) => {
  await context.grantPermissions(["camera", "microphone"]);
  await signUp(page);
  await page.goto(CALL_PAGE);

  const preview = page.getByLabel("Your camera");
  await expect(preview).toBeVisible();
  await expect(preview).toHaveJSProperty("paused", false);
  await page.getByRole("button", { name: "Play a test sound" }).click();
  await expect(page.getByText("Didn’t hear anything?")).toBeVisible();
  await expect(page.getByText("We can hear you.")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("devices.png"), fullPage: true });

  const microphone = page.getByRole("combobox", { name: "Microphone" });
  await microphone.click();
  await page.getByRole("option", { name: "Fake Audio Input 2" }).click();
  await expect(microphone).toContainText("Fake Audio Input 2");
  await expect(page.getByText("We can hear you.")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath("phone.png"), fullPage: true });
  await page.getByRole("button", { name: "Turn off camera" }).click();
  await expect(preview).toBeHidden();
  await expect(page.getByRole("button", { name: "Turn on camera" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("camera-off.png"), fullPage: true });
});

test("blocked access is explained and can be retried", async ({ page }, testInfo) => {
  await signUp(page);
  await page.goto(CALL_PAGE);

  const hint = page
    .getByRole("status")
    .filter({ hasText: "The browser doesn’t let Uroko use the camera and microphone" });
  await expect(hint).toContainText("Click the icon to the left of the page address");
  await expect(hint).toContainText("You can also join the lesson without it.");
  await page.screenshot({ path: testInfo.outputPath("blocked.png"), fullPage: true });
  await hint.getByRole("button", { name: "Try again" }).click();
  await expect(hint).toBeVisible();
});
