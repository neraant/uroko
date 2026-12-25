import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { createDatabase } from "@workspace/database/client";
import { accountTable, userTable } from "@workspace/database/schema/auth.schema";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { getTestDatabaseUrl } from "@workspace/database/testing";
import { PASSWORD, signIn, signOut, signUp } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

async function connectStudent(page: Page) {
  const me = (await (await page.request.get("/api/v1/auth/me")).json()) as { actor: { userId: string } };
  const { db, close } = createDatabase(getTestDatabaseUrl("app_e2e"));
  const userId = randomUUID();
  const studentId = randomUUID();
  const lessonId = randomUUID();
  const email = `mia-${userId}@example.com`;
  try {
    await db.insert(userTable).values({ id: userId, name: "Mia Novak", email, role: "student", emailVerified: true });
    await db.insert(accountTable).values({
      id: userId,
      accountId: userId,
      providerId: "credential",
      userId,
      password: await hashPassword(PASSWORD),
    });
    await db
      .insert(studentTable)
      .values({ id: studentId, tutorId: me.actor.userId, userId, name: "Mia Novak", currency: "EUR" });
    const endsAt = new Date(Date.UTC(2026, 2, 8, 11));
    await db.insert(lessonTable).values({
      id: lessonId,
      tutorId: me.actor.userId,
      studentId,
      startsAt: new Date(Date.UTC(2026, 2, 8, 10)),
      endsAt,
      format: "in_person",
      status: "completed",
    });
    await db.insert(lessonParticipantTable).values({ lessonId, studentId, price: 25_00, currency: "EUR" });
    await db.insert(chargeTable).values({
      id: randomUUID(),
      studentId,
      kind: "lesson",
      lessonId,
      amount: 25_00,
      currency: "EUR",
      chargedAt: endsAt,
    });
    await db.insert(chargeTable).values(
      [1, 15].map((day) => ({
        id: randomUUID(),
        studentId,
        kind: "manual" as const,
        description: `Textbook ${day}`,
        amount: 25_00,
        currency: "EUR",
        chargedAt: new Date(Date.UTC(2026, 2, day)),
      })),
    );
  } finally {
    await close();
  }
  return { studentId, email };
}

const row = (page: Page, text: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: text });
const balance = (page: Page, label: string, amount: string) =>
  page.getByText(label, { exact: true }).locator("..").getByText(amount, { exact: true });

test("a payment covers the oldest charges, is corrected and deleted, and the student sees it", async ({
  page,
}, testInfo) => {
  const tutor = await signUp(page);
  const { studentId, email } = await connectStudent(page);
  await page.goto(`/students/${studentId}/payments`);
  await expect(balance(page, "Debt", "€75")).toBeVisible();
  await expect(page.getByText("No payments yet")).toBeVisible();

  await page.getByRole("button", { name: "Record a payment" }).click();
  const form = page.getByRole("dialog", { name: "Record a payment" });
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByLabel("Amount")).toHaveAccessibleDescription(/Fill in this field/);
  await page.screenshot({ path: testInfo.outputPath("invalid.png") });
  await form.getByLabel("Amount").fill("40");
  await form.getByLabel("Comment").fill("For March");
  await form.getByRole("button", { name: "Save" }).click();

  await expect(balance(page, "Debt", "€35")).toBeVisible();
  await expect(row(page, "Textbook 15")).toContainText("Not paid");
  await expect(row(page, "Mar 8, 2026")).toContainText("Partly paid");
  await expect(row(page, "Mar 8, 2026")).toContainText("€15 of €25 paid");
  await expect(form).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath("tutor.png"), fullPage: true });

  await row(page, "Mar 8, 2026").getByRole("link", { name: "Lesson" }).click();
  const lessonPayment = page.getByRole("region", { name: "Payment" });
  await expect(lessonPayment).toContainText("Partly paid");
  await page.screenshot({ path: testInfo.outputPath("lesson.png"), fullPage: true });

  await page.goto("/students");
  await page.getByRole("combobox", { name: "Balance" }).click();
  await page.getByRole("option", { name: "In debt" }).click();
  await expect(row(page, "Mia Novak")).toContainText("€35");
  await page.screenshot({ path: testInfo.outputPath("debtors.png"), fullPage: true });

  await row(page, "Mia Novak").getByRole("link").click();
  await page.getByRole("navigation", { name: "Student", exact: true }).getByRole("link", { name: "Payments" }).click();
  await page.getByRole("button", { name: /^Actions for the payment of €40/ }).click();
  await page.getByRole("menuitem", { name: "Edit payment" }).click();
  await page.getByRole("dialog").getByLabel("Amount").fill("100,50");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(balance(page, "Prepayment", "€25.50")).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Change history" }).click();
  await expect(page.getByRole("dialog").getByRole("listitem")).toContainText(["Before: €40"]);
  await page.screenshot({ path: testInfo.outputPath("history.png") });
  await page.keyboard.press("Escape");

  await signOut(page, tutor.name);
  await signIn(page, email);
  await expect(page).toHaveURL("/dashboard");
  await page.goto("/payments");
  await expect(balance(page, "Prepayment", "€25.50")).toBeVisible();
  await expect(page.getByRole("heading", { name: `Tutor: ${tutor.name}` })).toBeVisible();
  await expect(page.getByRole("button", { name: "Record a payment" })).toBeHidden();
  await expect(page.getByRole("button", { name: /^Actions for/ })).toBeHidden();
  const forbidden = await page.request.post("/api/v1/payments", {
    data: { studentId, amount: 100, paidOn: "2026-03-01", method: "cash", comment: null },
  });
  expect(forbidden.status()).toBe(403);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath("student-phone.png"), fullPage: true });

  await page.setViewportSize({ width: 1280, height: 720 });
  await signOut(page, "Mia Novak");
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");
  await page.goto(`/students/${studentId}/payments`);
  await page.getByRole("button", { name: /^Actions for the payment of €100.50/ }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.screenshot({ path: testInfo.outputPath("delete.png") });
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(balance(page, "Debt", "€75")).toBeVisible();
  await page.context().addCookies([{ name: "uroko_locale", value: "ru", url: page.url() }]);
  await page.reload();
  await expect(balance(page, "Долг", "75 €")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("russian.png"), fullPage: true });
});
