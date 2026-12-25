import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createUser, signIn, signUp, waitForForm, withDatabase } from "./helpers";

async function allowAccess(page: Page, email: string): Promise<void> {
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Allow" }).click();
  await expect(page).toHaveURL(/\/settings\/google/);
}

async function addStudent(tutorId: string, name: string): Promise<void> {
  await withDatabase(async (db) => {
    await db.insert(studentTable).values({
      id: randomUUID(),
      tutorId,
      name,
      lessonPrice: 25_00,
      currency: "EUR",
    });
  });
}

async function chooseTomorrow(page: Page, time: string): Promise<void> {
  const tomorrow = new Date(Date.now() + 24 * 3_600_000);
  const month = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(tomorrow);
  const day = new RegExp(`${month} ${tomorrow.getUTCDate()}(st|nd|rd|th), ${tomorrow.getUTCFullYear()}`);
  await page.getByLabel("Date", { exact: true }).click();
  if (tomorrow.getUTCDate() === 1) {
    await page.getByRole("button", { name: /next month/i }).click();
  }
  await page.getByRole("button", { name: day }).click();
  await page.getByLabel("Start", { exact: true }).fill(time);
  await page.getByLabel("Start", { exact: true }).press("Tab");
}

async function connectCalendar(page: Page, googleEmail: string): Promise<void> {
  await page.goto("/settings/google");
  await page.getByRole("button", { name: "Connect Google Calendar" }).click();
  await allowAccess(page, googleEmail);
  const calendar = page.getByRole("combobox", { name: "Calendar for lessons" });
  await expect(calendar).toContainText("Main");
  await calendar.click();
  await page.getByRole("option", { name: "Lessons" }).click();
  await expect(page.getByText("Calendar changed")).toBeVisible();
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

test("a lesson created after connecting appears on the local Google calendar", async ({ page }, testInfo) => {
  const googleEmail = `ada-${randomUUID()}@gmail.example`;
  const tutor = await createUser("tutor", "Ada Lovelace");
  await addStudent(tutor.id, "Mia Novak");
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");
  await connectCalendar(page, googleEmail);

  await page.goto("/lessons/new");
  await waitForForm(page);
  await page.getByLabel("Student or group").fill("Mia Novak");
  await page.getByRole("option", { name: "Mia Novak" }).click();
  await chooseTomorrow(page, "18:00");
  await page.getByRole("button", { name: "Create lesson" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mia Novak" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("lesson.png"), fullPage: true });

  await expect(async () => {
    await page.goto("/dev/google");
    const account = page.locator("section").filter({ has: page.getByRole("heading", { name: googleEmail }) });
    await expect(account.getByText("Mia Novak")).toBeVisible();
    await expect(account.getByText("Lessons, from Uroko")).toBeVisible();
  }).toPass({ timeout: 60_000 });
  await page.screenshot({ path: testInfo.outputPath("google-event.png"), fullPage: true });
});
