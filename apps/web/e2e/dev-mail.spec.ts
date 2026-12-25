import { expect, test } from "@playwright/test";
import { waitForMail } from "./helpers";

test("a signed-out visitor reads an email in the local mailbox and follows its link", async ({ page }, testInfo) => {
  await page.goto("/dev/mail");
  await expect(page).toHaveTitle("Local mailbox | Uroko");
  await page.getByRole("button", { name: "Add samples" }).click();

  const emails = page.getByRole("list", { name: "Emails" });
  await emails.getByRole("button", { name: "Сброс пароля ada@example.com" }).first().click();
  await expect(page.frameLocator("iframe").getByRole("heading", { name: "Придумайте новый пароль" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("reset-ru.png"), fullPage: true });

  await emails.getByRole("button", { name: "Урок перенесён: Анна Смирнова" }).first().click();
  await expect(page.frameLocator("iframe").getByText("Стало: пятница, 22 января, 01:30–02:30 GMT+3")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("rescheduled-ru.png"), fullPage: true });

  await emails.getByRole("button", { name: "Confirm your email ada@example.com" }).first().click();
  const email = page.frameLocator("iframe");
  await expect(email.getByRole("heading", { name: "Confirm your email" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("confirm-en.png"), fullPage: true });

  const popup = page.waitForEvent("popup");
  await email.getByRole("link", { name: "Confirm email" }).click();
  await expect(await popup).toHaveURL("/sign-in?sample=1&token=sample");

  await page.getByRole("tab", { name: "Plain text" }).click();
  await expect(page.getByRole("tabpanel", { name: "Plain text" })).toContainText("Confirm email:");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("tab", { name: "Email" }).click();
  await expect(email.getByRole("link", { name: "Confirm email" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("phone.png"), fullPage: true });
});

test("a test takes a link from an email", async ({ page }) => {
  await page.request.post("/api/dev-mail");

  const filter = { to: "ada@example.com", subject: "Reset your password" };
  const first = await waitForMail(page, filter);
  expect(new URL(first.link).pathname).toBe("/sign-in");

  await page.request.post("/api/dev-mail");
  const second = await waitForMail(page, { ...filter, afterId: first.id });
  expect(second.id).not.toBe(first.id);
});
