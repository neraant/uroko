import { randomUUID } from "node:crypto";
import { type Browser, expect, type Page } from "@playwright/test";
import { chatMemberTable, chatTable } from "@workspace/database/schema/chat.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createUser, signIn, withDatabase } from "./helpers";

type AttachedFileType = { name: string; mimeType: string; buffer: Buffer };

export async function createDirectChat({ openedAt = new Date() } = {}) {
  const tutor = await createUser("tutor", "James Miller");
  const student = await createUser("student", "Mia Novak");
  const [studentId, chatId] = [randomUUID(), randomUUID()];
  await withDatabase(async (db) => {
    await db
      .insert(studentTable)
      .values({ id: studentId, tutorId: tutor.id, userId: student.id, name: "Mia Novak", currency: "EUR" });
    await db.insert(chatTable).values({ id: chatId, tutorId: tutor.id, studentId });
    await db
      .insert(chatMemberTable)
      .values([tutor, student].map(({ id }) => ({ chatId, userId: id, createdAt: openedAt })));
  });
  return { tutor, student, studentId, path: `/chats/${chatId}` };
}

export async function openChat(page: Page, { email }: { email: string }, path: string): Promise<void> {
  await signIn(page, email);
  await page.waitForURL("/dashboard");
  await page.goto(path);
  await expect(page.getByRole("textbox", { name: "Message" })).toBeVisible();
}

export async function openChatInNewWindow(browser: Browser, user: { email: string }, path: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await openChat(page, user, path);
  return page;
}

export async function attachFiles(page: Page, files: AttachedFileType[]): Promise<void> {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Attach files" }).click();
  await (await chooser).setFiles(files);
}

export async function sendFiles(page: Page, files: AttachedFileType[]): Promise<void> {
  await attachFiles(page, files);
  await expect(page.getByRole("list", { name: "Files", exact: true }).getByRole("status")).toHaveCount(files.length);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("list", { name: "Attached files" }).getByRole("listitem")).toHaveCount(files.length);
}
