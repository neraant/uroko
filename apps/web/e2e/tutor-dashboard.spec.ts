import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { changeLanguage, signUp } from "./helpers";
import { addStudent, call, connect, inDays, openAs, PHONE, toHomework } from "./homework-helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const READY = { timeout: 15_000 };
const DEBTS_RPC = "**/api/rpc/billing/listDebts**";

const block = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const rows = (page: Page, name: string) => block(page, name).getByRole("listitem");

async function addLesson(tutor: Page, studentId: string, startsAt: Date, format = "uroko"): Promise<string> {
  const lesson = { studentId, groupId: null, startsAt, durationMinutes: 60, price: 0, format };
  return (await call<{ id: string }>(tutor, "POST", "/lessons", lesson)).id;
}

async function sendMessage(from: Page, text: string): Promise<string> {
  const { items } = await call<{ items: { id: string }[] }>(from, "GET", "/chats");
  const chatId = items[0]?.id ?? "";
  await call(from, "POST", `/chats/${chatId}/messages`, { messageId: randomUUID(), text });
  return chatId;
}

test("a new tutor is led through the first steps until all of them are done", async ({ page }, testInfo) => {
  await signUp(page);
  const steps = block(page, "First steps");
  await expect(steps.getByRole("link")).toHaveText(["Add a student", "Create a lesson", "Send an invitation"], READY);
  await expect(page.getByText("No lessons today. Calm water.")).toBeVisible();
  await expect(page.getByText("No lessons planned for the next 7 days.")).toBeVisible();
  await expect(page.getByText("Nothing to review")).toBeVisible();
  await expect(page.getByText("Nobody owes you anything.")).toBeVisible();
  await expect(page.getByText("You’ve read everything.")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("new-tutor.png"), fullPage: true });

  await steps.getByRole("link", { name: "Add a student" }).click();
  await expect(page).toHaveURL("/students");
  const { id } = await call<{ id: string }>(page, "POST", "/students", { name: "Sam Reed" });
  await page.goto("/dashboard");
  await expect(steps.getByRole("listitem").first().getByRole("img", { name: "Done" })).toBeVisible(READY);
  await expect(steps.getByRole("link")).toHaveText(["Create a lesson", "Send an invitation"]);
  await page.screenshot({ path: testInfo.outputPath("one-step-done.png"), fullPage: true });

  await steps.getByRole("link", { name: "Create a lesson" }).click();
  await expect(page).toHaveURL("/lessons/new");
  await addLesson(page, id, inDays(1));
  await page.goto("/dashboard");
  await steps.getByRole("link", { name: "Send an invitation" }).click();
  await expect(page).toHaveURL(`/students/${id}/lessons`);
  await call(page, "POST", `/students/${id}/invitation`, { email: null, locale: "en" });
  await page.goto("/dashboard");
  await expect(rows(page, "Next 7 days")).toHaveCount(1, READY);
  await expect(steps).toBeHidden();
});

test("a tutor sees what needs attention, and each item leads to its place", async ({ browser }, testInfo) => {
  test.setTimeout(120_000);
  const tutor = await openAs(browser, "tutor", "Ada Lovelace");
  const mia = await openAs(browser, "student", "Mia Novak");
  const miaId = await addStudent(tutor, "Mia Novak");
  const leoId = await addStudent(tutor, "Leo Brown");
  await connect(tutor, mia, miaId);
  const nowId = await addLesson(tutor, miaId, new Date(Date.now() - 5 * 60_000));
  await addLesson(tutor, leoId, inDays(1), "in_person");
  await addLesson(tutor, miaId, inDays(3));
  await addLesson(tutor, miaId, inDays(10));
  const { id: homeworkId } = await call<{ id: string }>(tutor, "POST", "/homework", toHomework([miaId], inDays(2)));
  await call(mia, "POST", `/my-homework/${homeworkId}/submission`, { text: "Leaves are falling.", fileIds: [] });
  const charge = { description: "Textbook", amount: 30_00, discount: 0 };
  await call(tutor, "POST", `/students/${leoId}/charges`, charge);
  const chatId = await sendMessage(mia, "Hello!");

  await tutor.route(DEBTS_RPC, (route) => route.fulfill({ status: 500, json: {} }));
  await tutor.goto("/dashboard");
  await expect(block(tutor, "Debts").getByRole("alert")).toBeVisible(READY);
  await expect(rows(tutor, "Today")).toHaveCount(1);
  await expect(rows(tutor, "Homework to review")).toHaveCount(1);
  await expect(rows(tutor, "Unread messages")).toHaveCount(1);
  await tutor.screenshot({ path: testInfo.outputPath("one-block-failed.png"), fullPage: true });
  await tutor.unroute(DEBTS_RPC);
  await block(tutor, "Debts").getByRole("button", { name: "Try again" }).click();
  await expect(rows(tutor, "Debts")).toHaveText([/Leo Brown.*30/]);

  await expect(rows(tutor, "Next 7 days")).toHaveText([/Leo Brown.*In person/, /Mia Novak/]);
  await expect(block(tutor, "Next 7 days").getByRole("heading", { name: "Tomorrow" })).toBeVisible();
  await expect(tutor.getByRole("link", { name: "Join the call" })).toHaveCount(1);
  await sendMessage(mia, "Are you there?");
  await expect(rows(tutor, "Unread messages")).toContainText("2 unread messages");
  await tutor.screenshot({ path: testInfo.outputPath("dashboard.png"), fullPage: true });

  for (const [name, link, url] of [
    ["Today", "Join the call", `/lessons/${nowId}/call`],
    ["Today", "Mia Novak", `/lessons/${nowId}`],
    ["Homework to review", "Essay about autumn", new RegExp(`/homework/${homeworkId}\\?work=`)],
    ["Debts", "Leo Brown", `/students/${leoId}/payments`],
    ["Unread messages", "Mia Novak", `/chats/${chatId}`],
  ] as const) {
    await tutor.goto("/dashboard");
    await block(tutor, name).getByRole("link", { name: link }).click(READY);
    await expect(tutor).toHaveURL(url, READY);
  }

  await tutor.goto("/dashboard");
  await changeLanguage(tutor, "Ada Lovelace", "ru");
  await tutor.setViewportSize(PHONE.viewport);
  await expect(rows(tutor, "Сегодня")).toHaveCount(1);
  await expect(block(tutor, "Ближайшие 7 дней").getByRole("heading", { name: "Завтра" })).toBeVisible();
  await tutor.screenshot({ path: testInfo.outputPath("phone-russian.png"), fullPage: true });
  expect(await tutor.evaluate(() => document.documentElement.scrollWidth)).toBe(PHONE.viewport.width);
});
