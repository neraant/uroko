import { expect, test } from "@playwright/test";
import { signUp, waitForForm } from "./helpers";

test("a draft goes to the library and is used again", async ({ page }, testInfo) => {
  await signUp(page);
  await page.goto("/homework");
  await expect(page.getByRole("heading", { name: "No homework yet" })).toBeVisible();
  await page.getByRole("link", { name: "New homework" }).click();
  await waitForForm(page);

  await page.getByRole("button", { name: "Add a link" }).click();
  await page.getByLabel("Link 1", { exact: true }).fill("example.com");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByLabel("Title")).toHaveAccessibleDescription("Fill in this field");
  await expect(page.getByLabel("Link 1", { exact: true })).toHaveAccessibleDescription(/Enter a full link/);
  await page.screenshot({ path: testInfo.outputPath("form-errors.png"), fullPage: true });

  await page.getByLabel("Title").fill("Essay about autumn");
  await page.getByLabel("Description").fill("Two pages.\nUse at least five new words.");
  await page.getByLabel("Link 1", { exact: true }).fill("https://example.com/autumn");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("heading", { name: "Essay about autumn" })).toBeVisible();
  await expect(page.getByRole("link", { name: "https://example.com/autumn" })).toBeVisible();

  await page.getByRole("button", { name: "Save to library" }).click();
  await expect(page.getByText("Saved to the library")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("draft.png"), fullPage: true });

  const desktop = page.viewportSize();
  await page.setViewportSize({ width: 375, height: 700 });
  await page.screenshot({ path: testInfo.outputPath("draft-phone.png") });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.setViewportSize(desktop ?? { width: 1280, height: 720 });

  await page.goto("/homework/library");
  await page.getByRole("link", { name: "Essay about autumn" }).click();
  await page.getByRole("link", { name: "Use" }).click();
  await waitForForm(page);
  await expect(page.getByLabel("Description")).toHaveValue("Two pages.\nUse at least five new words.");
  await page.getByLabel("Title").fill("Essay about winter");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("heading", { name: "Essay about winter" })).toBeVisible();

  await page.goto("/homework/drafts");
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText([
    "Essay about winter",
    "Essay about autumn",
  ]);
  await page.screenshot({ path: testInfo.outputPath("drafts.png"), fullPage: true });

  await page.getByRole("link", { name: "Essay about winter" }).click();
  await page.getByRole("link", { name: "Edit" }).click();
  await waitForForm(page);
  await page.getByLabel("Title").fill("Essay about snow");
  await page.getByRole("button", { name: "Remove link 1" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Essay about snow" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Essay about snow" })).toBeVisible();
  await expect(page.getByRole("link", { name: "https://example.com/autumn" })).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath("edited.png"), fullPage: true });

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL("/homework/drafts");
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText(["Essay about autumn"]);
});
