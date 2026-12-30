import { randomUUID } from "node:crypto";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { fillSignIn } from "./helpers";

const SEND_RPC = "**/api/rpc/chat/send";
const SEED_PASSWORD = "password123";
const TUTOR = { email: "tutor2@example.com", name: "James Miller" };
const STUDENT = { email: "student@example.com", name: "Mia Novak" };
const OUTSIDER_EMAIL = "student2@example.com";

async function openChats(browser: Browser, email: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/sign-in");
  await fillSignIn(page, email, SEED_PASSWORD);
  await page.waitForURL("/dashboard");
  await page.goto("/chats");
  await expect(page.getByRole("main").getByRole("listitem").first()).toBeVisible();
  return page;
}

async function sendMessage(page: Page, text: string): Promise<void> {
  await page.getByRole("textbox", { name: "Message" }).fill(text);
  await page.getByRole("textbox", { name: "Message" }).press("Enter");
}

const findMessage = (page: Page, text: string) =>
  page.getByRole("log", { name: "Messages" }).getByRole("listitem").filter({ hasText: text });

test("a message arrives without a reload, is counted, read, and survives a lost connection", async ({
  browser,
}, testInfo) => {
  test.setTimeout(90_000);
  const greeting = `Hello ${randomUUID()}`;
  const answer = `An answer ${randomUUID()}`;
  const missed = `Missed ${randomUUID()}`;
  const tutor = await openChats(browser, TUTOR.email);
  const student = await openChats(browser, STUDENT.email);
  await tutor.getByRole("link", { name: STUDENT.name }).click();

  await sendMessage(tutor, greeting);

  await expect(findMessage(tutor, greeting).getByRole("img", { name: "Sent" })).toBeVisible();
  const chat = student.getByRole("main").getByRole("listitem").filter({ hasText: greeting });
  await expect(chat).toContainText("unread message");
  await expect(student.getByRole("main").getByRole("listitem").first()).toContainText(TUTOR.name);
  await student.screenshot({ path: testInfo.outputPath("list-unread.png"), fullPage: true });

  await chat.getByRole("link").click();
  await expect(findMessage(student, greeting)).toBeVisible();
  await expect(findMessage(tutor, greeting).getByRole("img", { name: "Read" })).toBeVisible();

  await student.route(SEND_RPC, (route) => route.abort());
  await sendMessage(student, answer);
  await expect(findMessage(student, answer)).toContainText("Not sent");
  await student.screenshot({ path: testInfo.outputPath("not-sent.png"), fullPage: true });
  await student.reload();
  await expect(findMessage(student, answer)).toContainText("Not sent");

  await student.unroute(SEND_RPC);
  await findMessage(student, answer).getByRole("button", { name: "Send again" }).click();
  await expect(findMessage(tutor, answer)).toBeVisible();
  await expect(findMessage(student, answer).getByRole("img", { name: "Read" })).toBeVisible();
  await student.reload();
  await expect(findMessage(student, answer)).toHaveCount(1);
  await tutor.screenshot({ path: testInfo.outputPath("delivered.png"), fullPage: true });

  await student.context().setOffline(true);
  await sendMessage(tutor, missed);
  await expect(findMessage(tutor, missed).getByRole("img", { name: "Sent" })).toBeVisible();
  await expect(findMessage(student, missed)).toBeHidden();
  await student.context().setOffline(false);
  await expect(findMessage(student, missed)).toBeVisible();

  const outsider = await openChats(browser, OUTSIDER_EMAIL);
  await outsider.goto(tutor.url());
  await expect(outsider.getByText("This chat doesn’t exist, or you no longer have access to it.")).toBeVisible();
  await expect(outsider.getByText(greeting)).toBeHidden();
});
