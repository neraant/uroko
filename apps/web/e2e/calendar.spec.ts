import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("the calendar switches between day, week, month and list and keeps the place after a reload", async ({
  page,
}, testInfo) => {
  await signUp(page);
  await page.goto("/calendar?view=week&date=2027-03-10");
  const title = page.getByRole("heading", { level: 2 });
  const view = (name: string) => page.getByRole("tab", { name });
  await expect(view("Week")).toHaveAttribute("aria-selected", "true");
  await expect(title).toHaveText(/^Mar 7\s–\s13, 2027$/);
  await page.screenshot({ path: testInfo.outputPath("week.png") });

  await page.getByRole("button", { name: "Forward" }).click();
  await expect(title).toHaveText(/^Mar 14\s–\s20, 2027$/);

  await view("Month").click();
  await expect(title).toHaveText("March 2027");
  await page.screenshot({ path: testInfo.outputPath("month.png") });

  await page.getByRole("link", { name: "March 18, 2027" }).click();
  await expect(view("Day")).toHaveAttribute("aria-selected", "true");
  await expect(title).toHaveText("March 18, 2027");
  await page.screenshot({ path: testInfo.outputPath("day.png") });

  await page.reload();
  await expect(title).toHaveText("March 18, 2027");

  await view("Day").press("ArrowLeft");
  await view("List").press("Enter");
  await expect(page.getByRole("heading", { name: "Not a single lesson in sight" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("list.png") });

  await page.getByRole("button", { name: "Today" }).click();
  await expect(page.getByRole("button", { name: "Today" })).toBeDisabled();
});

test("on a phone in Russian the calendar opens on today", async ({ page, baseURL }, testInfo) => {
  await signUp(page);
  await page.context().addCookies([{ name: "uroko_locale", value: "ru", url: baseURL }]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/calendar");

  await expect(page.getByRole("tab", { name: "День" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "Сегодня" })).toBeDisabled();
  await page.screenshot({ path: testInfo.outputPath("phone-day.png") });
  await page.getByRole("tab", { name: "Месяц" }).click();
  await expect(page.getByRole("columnheader").first()).toContainText("понедельник");
  await page.screenshot({ path: testInfo.outputPath("phone-month.png") });
});
