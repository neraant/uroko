import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { chargeTable, paymentTable } from "@workspace/database/schema/billing.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { changeLanguage, createUser, signIn, signOut, signUp, waitForMail, withDatabase } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

async function createStudents(page: Page, userId: string) {
  const me = (await (await page.request.get("/api/v1/auth/me")).json()) as { workspace: { userId: string } };
  const mia = { id: randomUUID(), tutorId: me.workspace.userId, userId, name: "Mia Novak", currency: "EUR" };
  const leo = { id: randomUUID(), tutorId: me.workspace.userId, name: "Leo Brandt", currency: "USD" };
  const charge = { kind: "manual" as const, description: "Textbook", chargedAt: new Date(Date.UTC(2026, 2, 10)) };
  const payment = { method: "transfer" as const, createdAt: new Date(Date.UTC(2026, 2, 12)) };
  await withDatabase(async (db) => {
    await db.insert(studentTable).values([mia, leo]);
    await db.insert(chargeTable).values([
      { ...charge, id: randomUUID(), studentId: mia.id, amount: 75_00, currency: "EUR" },
      { ...charge, id: randomUUID(), studentId: leo.id, amount: 30_00, currency: "USD" },
    ]);
    await db.insert(paymentTable).values([
      {
        ...payment,
        id: randomUUID(),
        studentId: mia.id,
        amount: 40_50,
        currency: "EUR",
        paidOn: "2026-03-12",
        comment: '=HYPERLINK("https://example.com")',
      },
      { ...payment, id: randomUUID(), studentId: mia.id, amount: 5_00, currency: "EUR", paidOn: "2026-04-01" },
    ]);
  });
  return { miaId: mia.id };
}

async function chooseDate(page: Page, label: string, { year, month, day }: Record<string, string>) {
  await page.getByLabel(label, { exact: true }).click();
  const calendar = page.getByRole("dialog");
  await calendar
    .getByRole("combobox")
    .nth(1)
    .selectOption(year ?? "");
  await calendar
    .getByRole("combobox")
    .nth(0)
    .selectOption(month ?? "");
  await calendar.getByRole("button", { name: day }).click();
  await expect(calendar).toBeHidden();
}

test("the tutor sees debts and period totals, sends a reminder and exports payments", async ({ page }, testInfo) => {
  const student = await createUser("student", "Mia Novak");
  const tutor = await signUp(page);
  await page.goto("/payments");
  await expect(page.getByText("Nobody owes you anything.")).toBeVisible();
  await expect(page.getByText("Nothing was charged or received in this period.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Export payments to CSV" })).toBeDisabled();
  await page.screenshot({ path: testInfo.outputPath("empty.png"), fullPage: true });

  const { miaId } = await createStudents(page, student.id);
  await page.reload();
  const debts = page.getByRole("region", { name: "Debts" });
  await expect(debts.getByRole("listitem")).toHaveText([/Leo Brandt\$30No account to remind/, /Mia Novak€29\.50/]);
  await page.getByRole("combobox", { name: "Period" }).click();
  await page.getByRole("option", { name: "Choose dates" }).click();
  await chooseDate(page, "From", { year: "2026", month: "2", day: "March 1st" });
  await chooseDate(page, "To", { year: "2026", month: "2", day: "March 31st" });
  await expect(page.getByRole("row")).toHaveText([/Currency/, /EUR€75€40\.50/, /USD\$30\$0/]);

  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export payments to CSV" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("payments-2026-03-01-2026-03-31.csv");
  expect(await readFile(await download.path(), "utf8")).toBe(
    "\uFEFFDate,Student,Amount,Currency,Payment method,Comment\r\n" +
      `2026-03-12,Mia Novak,40.50,EUR,Bank transfer,"'=HYPERLINK(""https://example.com"")"\r\n`,
  );

  await debts.getByRole("button", { name: "Send a payment reminder to Mia Novak" }).click();
  await expect(debts.getByText("Reminded today")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("overview.png"), fullPage: true });
  const mail = await waitForMail(page, { to: student.email, subject: `Payment reminder: ${tutor.name}` });
  expect(mail.text).toContain("€29.50");
  const repeated = await page.request.post(`/api/v1/debts/${miaId}/reminders`);
  expect(repeated.status()).toBe(409);

  await changeLanguage(page, tutor.name, "ru");
  await expect(page.getByText("Напоминание отправлено сегодня")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath("russian-phone.png"), fullPage: true });

  await page.setViewportSize({ width: 1280, height: 720 });
  await changeLanguage(page, tutor.name, "en");
  await signOut(page, tutor.name);
  await signIn(page, student.email);
  await expect(page).toHaveURL("/dashboard");
  expect((await page.request.get("/api/v1/debts")).status()).toBe(403);
});
