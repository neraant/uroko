import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { chatMemberTable, chatTable, messageTable } from "@workspace/database/schema/chat.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createUser, fillSignIn, signIn, waitForMail, withDatabase } from "./helpers";

const SUBJECT = "Confirm that you want to delete your account";

async function createGroupWithChat() {
  const tutor = await createUser("tutor", "James Miller");
  const student = await createUser("student", "Mia Novak");
  const [studentId, groupId, chatId] = [randomUUID(), randomUUID(), randomUUID()];
  await withDatabase(async (db) => {
    await db
      .insert(studentTable)
      .values({ id: studentId, tutorId: tutor.id, userId: student.id, name: "Mia Novak", currency: "EUR" });
    await db
      .insert(groupTable)
      .values({ id: groupId, tutorId: tutor.id, name: "Evening group", lessonPrice: 1000, currency: "EUR" });
    await db.insert(groupMemberTable).values({ groupId, studentId });
    await db.insert(chatTable).values({ id: chatId, tutorId: tutor.id, groupId });
    await db.insert(chatMemberTable).values([tutor, student].map(({ id }) => ({ chatId, userId: id })));
    await db.insert(messageTable).values({ id: randomUUID(), chatId, authorId: student.id, text: "Hello everyone" });
  });
  return { tutor, student, studentId, chatId };
}

async function signInAs(page: Page, email: string): Promise<void> {
  await signIn(page, email);
  await page.waitForURL("/dashboard");
}

async function requestLink(page: Page, email: string): Promise<string> {
  await page.goto("/settings/account");
  await page.getByRole("button", { name: "Delete account" }).click();
  await page.getByRole("button", { name: "Send me the link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  return (await waitForMail(page, { to: email, subject: SUBJECT })).link;
}

test("a tutor sees what will be lost, confirms by email and loses the account", async ({ page, browser }, testInfo) => {
  const { tutor, student } = await createGroupWithChat();
  await signInAs(page, tutor.email);
  await page.goto("/settings/account");
  await page.getByRole("button", { name: "Delete account" }).click();
  await expect(page.getByRole("list", { name: "Delete account" }).getByRole("listitem")).toHaveText([
    "1 student with their card and notes",
    "1 group",
    "1 chat message",
  ]);
  await page.screenshot({ path: testInfo.outputPath("losses.png"), fullPage: true });

  await page.getByRole("button", { name: "Send me the link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("link-sent.png") });
  const { link } = await waitForMail(page, { to: tutor.email, subject: SUBJECT });

  const phone = await (await browser.newContext()).newPage();
  await phone.goto(link);
  await fillSignIn(phone, tutor.email);
  await expect(phone.getByRole("heading", { name: "Delete your account?" })).toBeVisible();
  await expect(phone.getByText("1 student with their card and notes")).toBeVisible();
  await phone.screenshot({ path: testInfo.outputPath("confirm.png"), fullPage: true });
  await phone.getByRole("button", { name: "Delete forever" }).click();
  await expect(phone.getByText("Your account is deleted.")).toBeVisible();
  await phone.screenshot({ path: testInfo.outputPath("deleted.png") });

  await fillSignIn(phone, tutor.email);
  await expect(phone.getByText("Wrong email or password.")).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in/);

  await signInAs(phone, student.email);
  await phone.goto("/chats");
  await expect(phone.getByText("Evening group")).toBeHidden();
  await phone.context().close();
});

test("a student leaves, and the tutor keeps the card and the messages", async ({ page, browser }, testInfo) => {
  const { tutor, student, studentId, chatId } = await createGroupWithChat();
  await signInAs(page, student.email);
  const link = await requestLink(page, student.email);
  await page.goto(link);
  await expect(page.getByText("1 tutor and the chat with them")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("student-confirm.png"), fullPage: true });
  await page.getByRole("button", { name: "Delete forever" }).click();
  await expect(page.getByText("Your account is deleted.")).toBeVisible();

  const tutorPage = await (await browser.newContext()).newPage();
  await signInAs(tutorPage, tutor.email);
  await tutorPage.goto(`/chats/${chatId}`);
  await expect(tutorPage.getByText("Hello everyone")).toBeVisible();
  await expect(tutorPage.getByText("Deleted user")).toBeVisible();
  await tutorPage.screenshot({ path: testInfo.outputPath("deleted-user.png") });
  await tutorPage.goto(`/students/${studentId}`);
  await expect(tutorPage.getByRole("heading", { name: "Mia Novak" })).toBeVisible();
  await tutorPage.context().close();
});

test("someone else's link deletes nothing", async ({ page, browser }, testInfo) => {
  const owner = await createUser("tutor", "James Miller");
  await signInAs(page, owner.email);
  const link = await requestLink(page, owner.email);

  const stranger = await createUser("tutor", "Eve Stone");
  const strangerPage = await (await browser.newContext()).newPage();
  await signInAs(strangerPage, stranger.email);
  await strangerPage.goto(link);
  await strangerPage.getByRole("button", { name: "Delete forever" }).click();
  await expect(strangerPage.getByRole("heading", { name: "This link no longer works" })).toBeVisible();
  await strangerPage.screenshot({ path: testInfo.outputPath("invalid-link.png") });
  await strangerPage.getByRole("link", { name: "Go to account settings" }).click();
  await expect(strangerPage.getByRole("heading", { name: "Delete account" })).toBeVisible();
  await strangerPage.context().close();

  await page.goto(link);
  await page.getByRole("link", { name: "Keep my account" }).click();
  await expect(page).toHaveURL("/settings/account");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the screens fit in Russian, and the email is in Russian", async ({ page }, testInfo) => {
    const { tutor } = await createGroupWithChat();
    await signInAs(page, tutor.email);
    const saved = await page.request.patch("/api/v1/profile", { data: { locale: "ru" } });
    expect(saved.ok()).toBe(true);
    await page.goto("/settings/account");
    await page.getByRole("button", { name: "Удалить аккаунт" }).click();
    await expect(page.getByText("1 ученик с карточкой и заметками")).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("phone-losses-ru.png") });
    await page.getByRole("button", { name: "Прислать ссылку" }).click();
    await expect(page.getByRole("heading", { name: "Проверьте почту" })).toBeVisible();

    const { link } = await waitForMail(page, { to: tutor.email, subject: "Подтвердите удаление аккаунта" });
    await page.goto(link);
    await expect(page.getByRole("button", { name: "Удалить навсегда" })).toBeVisible();
    await expect(page.getByText("1 ученик с карточкой и заметками")).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("phone-confirm-ru.png"), fullPage: true });
    const hasSidewaysScroll = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasSidewaysScroll).toBe(false);
  });
});
