import { randomUUID } from "node:crypto";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { chatMemberTable, chatTable } from "@workspace/database/schema/chat.schema";
import { canvas, countPhotoPixels, createPhoto, expectShapes } from "./board-helpers";
import {
  CALL_LAUNCH_OPTIONS,
  createLesson,
  enterCall,
  expectPlaying,
  findParticipant,
  markElement,
  MINUTE_MS,
  openAs,
} from "./call-helpers";
import { attachFiles, openChat, sendFiles } from "./chat-helpers";
import { changeLanguage, createUser, withDatabase } from "./helpers";
import { PDF_FILE, TEXT_FILE } from "./sample-files";

const DAY_MS = 24 * 60 * MINUTE_MS;

test.use({ launchOptions: CALL_LAUNCH_OPTIONS });

type MemberType = { id: string; joinedAt?: Date };

async function createChat(owner: { tutorId: string; studentId?: string; groupId?: string }, members: MemberType[]) {
  const chatId = randomUUID();
  await withDatabase(async (db) => {
    await db.insert(chatTable).values({ id: chatId, ...owner });
    await db
      .insert(chatMemberTable)
      .values(members.map(({ id, joinedAt = new Date(0) }) => ({ chatId, userId: id, createdAt: joinedAt })));
  });
  return `/chats/${chatId}`;
}

async function openInNewWindow(browser: Browser, options?: Parameters<Browser["newContext"]>[0]): Promise<Page> {
  return (await browser.newContext(options)).newPage();
}

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true });
const panel = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

async function sendText(page: Page, text: string): Promise<void> {
  await page.getByRole("textbox", { name: "Message" }).fill(text);
  await button(page, "Send").click();
}

test("the chat with the student opens in the call with its history, a counter and files next to the video", async ({
  browser,
}, testInfo) => {
  test.setTimeout(90_000);
  const { tutor, student, studentCardId, lessonUrl } = await createLesson();
  const chatPath = await createChat({ tutorId: tutor.id, studentId: studentCardId }, [tutor, student]);
  const [tutorPage, studentPage] = await Promise.all([openInNewWindow(browser), openInNewWindow(browser)]);
  await openChat(tutorPage, tutor, chatPath);
  await sendText(tutorPage, "Please read this before the lesson");
  await sendFiles(tutorPage, [PDF_FILE]);
  await tutorPage.goto(`${lessonUrl}/call`);
  await button(tutorPage, "Join the call").click();
  await enterCall(studentPage, student.email, lessonUrl);
  const video = studentPage.getByLabel("Camera: Anna Petrova");
  await expectPlaying(video);
  await markElement(video);

  await expect(button(studentPage, "Chat 2 unread messages")).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("unread.png") });
  await button(studentPage, "Chat 2 unread messages").click();
  const studentChat = panel(studentPage, "Chat");
  await expect(studentChat.getByText("Please read this before the lesson")).toBeVisible();
  await button(studentPage, "Chat").click();
  await expect(studentChat).toBeHidden();
  await expect(button(studentPage, "Chat")).toBeVisible();
  await button(studentPage, "Chat").click();

  const draft = studentChat.getByRole("textbox", { name: "Message" });
  await draft.fill("I have a question");
  await studentChat.getByRole("button", { name: "Exercises.pdf" }).press("Enter");
  await expect(studentChat.getByText("Unit 1. Present Perfect")).toBeVisible();
  await expect(video).toBeInViewport();
  await expect(button(studentPage, "Show to everyone")).toBeHidden();
  await studentPage.screenshot({ path: testInfo.outputPath("file-in-chat.png") });
  await button(studentPage, "Back to the chat").click();
  await expect(studentChat.getByRole("button", { name: "Exercises.pdf" })).toBeFocused();
  await expect(draft).toHaveValue("I have a question");

  let finishUpload = () => {};
  const isUploading = new Promise<void>((resolve) => (finishUpload = resolve));
  await studentPage.route("**/api/dev-storage/**", async (route) => {
    await isUploading;
    await route.continue();
  });
  await attachFiles(studentPage, [TEXT_FILE]);
  await expect(studentChat.getByRole("progressbar", { name: "Uploading Vocabulary.txt" })).toBeVisible();
  await button(studentPage, "Chat").click();
  await expect(studentChat).toBeHidden();
  finishUpload();
  await button(studentPage, "Chat").click();
  await expect(studentChat.getByText("Uploaded")).toBeVisible();
  await button(studentPage, "Send").click();

  await expect(button(tutorPage, "Chat 1 unread message")).toBeVisible();
  await button(tutorPage, "Chat 1 unread message").click();
  await expect(panel(tutorPage, "Chat").getByText("I have a question")).toBeVisible();
  await expect(video).toHaveAttribute("data-marked", "yes");
  await expectPlaying(video);

  await button(studentPage, "Leave the call").click();
  await studentPage.goto(chatPath);
  await expect(studentPage.getByRole("log").getByText("I have a question")).toBeVisible();
});

test("the tutor shows a material to the whole group", async ({ browser }, testInfo) => {
  test.setTimeout(120_000);
  const leo = await createUser("student", "Leo Brown");
  const { tutor, student, groupId, lessonUrl } = await createLesson({ classmate: { id: leo.id, name: "Leo Brown" } });
  const chatPath = await createChat({ tutorId: tutor.id, groupId: groupId ?? undefined }, [tutor, student, leo]);
  const [tutorPage, miaPage, leoPage] = await Promise.all([
    openInNewWindow(browser),
    openInNewWindow(browser),
    openInNewWindow(browser),
  ]);
  await openChat(tutorPage, tutor, chatPath);
  await sendFiles(tutorPage, [PDF_FILE]);
  await tutorPage.goto(`${lessonUrl}/call`);
  await button(tutorPage, "Join the call").click();
  await enterCall(miaPage, student.email, lessonUrl);
  await openAs(leoPage, leo.email, "/dashboard");
  await changeLanguage(leoPage, "Leo Brown", "ru");
  await leoPage.setViewportSize({ width: 390, height: 844 });
  await leoPage.goto(`${lessonUrl}/call`);
  await button(leoPage, "Войти в звонок").click();
  await expect(findParticipant(tutorPage, "Leo Brown")).toBeVisible();

  await button(miaPage, "Chat 1 unread message").click();
  await panel(miaPage, "Chat").getByRole("textbox", { name: "Message" }).fill("Not sent yet");
  await button(tutorPage, "Chat").click();
  await panel(tutorPage, "Chat").getByRole("button", { name: "Exercises.pdf" }).click();
  await tutorPage.route("**/call/showMaterial", (route) => route.abort());
  await button(tutorPage, "Show to everyone").click();
  await expect(tutorPage.getByText("No connection. Check your internet and try again.")).toBeVisible();
  await tutorPage.unroute("**/call/showMaterial");
  await button(tutorPage, "Show to everyone").click();
  await expect(tutorPage.getByText("The file is shown to everyone in the lesson")).toBeVisible();
  await tutorPage.screenshot({ path: testInfo.outputPath("tutor-shows.png") });

  await expect(panel(miaPage, "Shown to all").getByText("Unit 1. Present Perfect")).toBeVisible();
  await expect(miaPage.getByLabel("Camera: Anna Petrova")).toBeInViewport();
  await expect(panel(miaPage, "Chat").getByRole("textbox", { name: "Message" })).toHaveValue("Not sent yet");
  await miaPage.screenshot({ path: testInfo.outputPath("student-sees.png") });
  await expect(panel(leoPage, "Для всех").getByText("Unit 1. Present Perfect")).toBeVisible();
  await leoPage.screenshot({ path: testInfo.outputPath("student-sees-phone-ru.png") });

  await expect(button(leoPage, "Выйти из звонка")).toBeInViewport();
  await button(miaPage, "Shown to all").click();
  await expect(panel(miaPage, "Shown to all")).toBeHidden();
});

test("a shown material stays closed to a student who has no access to it", async ({ browser }, testInfo) => {
  test.setTimeout(60_000);
  const { tutor, student, studentCardId, lessonUrl } = await createLesson();
  const chatPath = await createChat({ tutorId: tutor.id, studentId: studentCardId }, [
    tutor,
    { id: student.id, joinedAt: new Date(Date.now() + DAY_MS) },
  ]);
  const [tutorPage, studentPage] = await Promise.all([openInNewWindow(browser), openInNewWindow(browser)]);
  await openChat(tutorPage, tutor, chatPath);
  await sendFiles(tutorPage, [PDF_FILE]);
  await tutorPage.goto(`${lessonUrl}/call`);
  await button(tutorPage, "Join the call").click();
  await enterCall(studentPage, student.email, lessonUrl);

  await button(tutorPage, "Chat").click();
  await panel(tutorPage, "Chat").getByRole("button", { name: "Exercises.pdf" }).click();
  await button(tutorPage, "Show to everyone").click();

  await expect(panel(studentPage, "Shown to all").getByText("you don’t have access to it")).toBeVisible();
  await expect(studentPage.getByText("Exercises.pdf")).toBeHidden();
  await studentPage.screenshot({ path: testInfo.outputPath("no-access.png") });
});

test("the tutor puts an image from the chat on a whiteboard", async ({ browser }, testInfo) => {
  test.setTimeout(120_000);
  const { tutor, student, studentCardId, lessonId, lessonUrl } = await createLesson();
  const chatPath = await createChat({ tutorId: tutor.id, studentId: studentCardId }, [tutor, student]);
  const permissions = ["clipboard-read", "clipboard-write"];
  const [tutorPage, studentPage] = await Promise.all([
    openInNewWindow(browser, { permissions }),
    openInNewWindow(browser, { permissions }),
  ]);
  await openChat(tutorPage, tutor, chatPath);
  await sendFiles(tutorPage, [await createPhoto(tutorPage)]);
  const created = await tutorPage.request.post("/api/v1/boards", { data: { name: "Fractions", lessonId } });
  const { id: boardId } = (await created.json()) as { id: string };
  await tutorPage.request.patch(`/api/v1/lessons/${lessonId}/boards/${boardId}`, { data: { isOpenToStudents: true } });
  await tutorPage.goto(`${lessonUrl}/call`);
  await button(tutorPage, "Join the call").click();
  await enterCall(studentPage, student.email, lessonUrl);

  await button(studentPage, "Chat 1 unread message").click();
  await panel(studentPage, "Chat").getByRole("button", { name: "photo.png" }).click();
  await expect(button(studentPage, "Back to the chat")).toBeVisible();
  await expect(button(studentPage, "Insert into a whiteboard")).toBeHidden();
  await button(studentPage, "Whiteboards").click();
  await panel(studentPage, "Whiteboards").getByRole("button", { name: "Fractions" }).click();
  await expect(canvas(studentPage)).toBeVisible({ timeout: 30_000 });

  await button(tutorPage, "Chat").click();
  await panel(tutorPage, "Chat").getByRole("button", { name: "photo.png" }).click();
  await button(tutorPage, "Insert into a whiteboard").click();
  await expect(tutorPage.getByText("Choose a whiteboard for the image")).toBeVisible();
  await tutorPage.screenshot({ path: testInfo.outputPath("choose-board.png") });
  await tutorPage.route("**/board/addImage", (route) => route.abort());
  await panel(tutorPage, "Whiteboards").getByRole("button", { name: "Fractions", exact: true }).click();
  await expect(tutorPage.getByText("No connection. Check your internet and try again.")).toBeVisible({
    timeout: 30_000,
  });
  await tutorPage.unroute("**/board/addImage");
  await button(tutorPage, "Insert into a whiteboard").click();

  await expect.poll(() => countPhotoPixels(studentPage), { timeout: 15_000 }).toBeGreaterThan(1_000);
  await expectShapes(studentPage, ["image"]);
  await expect.poll(() => countPhotoPixels(tutorPage)).toBeGreaterThan(1_000);
  await tutorPage.screenshot({ path: testInfo.outputPath("image-on-board.png") });

  await tutorPage.goto("/dashboard");
  await changeLanguage(tutorPage, "Anna Petrova", "ru");
  await tutorPage.setViewportSize({ width: 390, height: 844 });
  await tutorPage.goto(`${lessonUrl}/call`);
  await button(tutorPage, "Войти в звонок").click();
  await button(tutorPage, "Чат").click();
  await panel(tutorPage, "Чат").getByRole("button", { name: "photo.png" }).click();
  await button(tutorPage, "Вставить на доску").click();
  await expect(tutorPage.getByText("Выберите доску для изображения")).toBeVisible();
  await tutorPage.screenshot({ path: testInfo.outputPath("choose-board-phone-ru.png") });
  await panel(tutorPage, "Доски").getByRole("button", { name: "Fractions", exact: true }).click();
  await expectShapes(studentPage, ["image", "image"]);
  await tutorPage.screenshot({ path: testInfo.outputPath("image-on-board-phone-ru.png") });
});

test("the call says when the lesson has no chat yet", async ({ page }) => {
  const { tutor, lessonUrl } = await createLesson();
  await enterCall(page, tutor.email, lessonUrl);

  await button(page, "Chat").click();

  await expect(panel(page, "Chat").getByText("The chat will open here when the student joins Uroko.")).toBeVisible();
});
