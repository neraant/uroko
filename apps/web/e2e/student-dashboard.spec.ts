import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { changeLanguage } from "./helpers";
import { call, connect, inDays, openAs, PHONE, toHomework } from "./homework-helpers";

const PAGE_READY_MS = 15_000;
const UNFINISHED_RPC = "**/api/rpc/homework/listUnfinished*";

const block = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

const addStudent = async (tutor: Page, name: string) =>
  (await call<{ id: string }>(tutor, "POST", "/students", { name, currency: "EUR" })).id;

async function giveHomework(tutor: Page, studentId: string, title: string, dueAt: Date): Promise<string> {
  const { id } = await call<{ id: string }>(tutor, "POST", "/homework", { ...toHomework([studentId], dueAt), title });
  return id;
}

async function returnWork(tutor: Page, student: Page, id: string): Promise<void> {
  await call(student, "POST", `/my-homework/${id}/submission`, { text: "Leaves are falling.", fileIds: [] });
  const { works } = await call<{ works: { id: string }[] }>(tutor, "GET", `/homework/${id}`);
  const path = `/homework/${id}/works/${works[0]?.id}`;
  await call(tutor, "POST", `${path}/review`);
  const { versions } = await call<{ versions: { id: string }[] }>(tutor, "GET", path);
  await call(tutor, "PUT", `${path}/review`, {
    versionId: versions[0]?.id,
    comment: "Add an ending, please.",
    grade: "",
    fileIds: [],
    verdict: "needs_changes",
  });
}

async function sendMessage(tutor: Page, title: string, text: string): Promise<void> {
  const { items } = await call<{ items: { id: string; title: string }[] }>(tutor, "GET", "/chats");
  const chat = items.find((item) => item.title === title);
  await call(tutor, "POST", `/chats/${chat?.id}/messages`, { messageId: randomUUID(), text });
}

const createLesson = (tutor: Page, audience: { studentId: string } | { groupId: string }, startsAt: Date) =>
  call(tutor, "POST", "/lessons", {
    studentId: null,
    groupId: null,
    ...audience,
    startsAt,
    durationMinutes: 60,
    price: 20_00,
    format: "uroko",
  });

test("a student of two tutors sees what needs attention and whose it is", async ({ browser }, testInfo) => {
  test.setTimeout(120_000);
  const shot = (name: string) => mia.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
  const ada = await openAs(browser, "tutor", "Ada Lovelace");
  const alan = await openAs(browser, "tutor", "Alan Turing");
  const mia = await openAs(browser, "student", "Mia Novak");
  const [withAda, withAlan] = [await addStudent(ada, "Mia Novak"), await addStudent(alan, "Mia N.")];
  await connect(ada, mia, withAda);
  await connect(alan, mia, withAlan);

  const { id: groupId } = await call<{ id: string }>(alan, "POST", "/groups", {
    name: "Logic club",
    subject: null,
    lessonPrice: 15_00,
    currency: "EUR",
    members: [{ studentId: withAlan, lessonPrice: null }],
  });
  await createLesson(ada, { studentId: withAda }, inDays(3));
  await createLesson(alan, { groupId }, new Date(Date.now() + 5 * 60_000));

  await giveHomework(ada, withAda, "Read a chapter", inDays(5));
  await returnWork(ada, mia, await giveHomework(ada, withAda, "Essay about autumn", inDays(3)));
  const overdue = await giveHomework(alan, withAlan, "Truth tables", inDays(1));
  await call(alan, "PATCH", `/homework/${overdue}`, { ...toHomework([withAlan], inDays(-1)), title: "Truth tables" });

  const charge = { description: "Textbook", discount: 0 };
  await call(ada, "POST", `/students/${withAda}/charges`, { ...charge, amount: 29_50 });
  await call(alan, "POST", `/students/${withAlan}/charges`, { ...charge, amount: 10_00 });
  await sendMessage(alan, "Logic club", "Bring your notebooks");

  await mia.goto("/dashboard");
  const lesson = block(mia, "Next lesson");
  await expect(lesson.getByRole("link", { name: "Logic club" })).toBeVisible({ timeout: PAGE_READY_MS });
  await expect(lesson).toContainText("Tutor: Alan Turing");
  await expect(lesson.getByRole("link", { name: "Join the call" })).toBeVisible();

  const homework = block(mia, "Homework to do").getByRole("listitem");
  await expect(homework).toHaveText([
    /Truth tables.*Alan Turing.*Overdue/,
    /Essay about autumn.*Ada Lovelace.*Needs changes/,
    /Read a chapter.*Ada Lovelace.*Assigned/,
  ]);

  await expect(block(mia, "Balance").getByRole("listitem")).toHaveText([
    /Alan Turing.*Debt.*€10/,
    /Ada Lovelace.*Debt.*€29\.50/,
  ]);

  const messages = block(mia, "Unread messages").getByRole("listitem");
  await expect(messages).toHaveText([/Logic club.*Alan Turing.*Bring your notebooks/]);
  await sendMessage(ada, "Mia Novak", "See you on Friday");
  await expect(messages).toHaveText([/Ada Lovelace.*See you on Friday/, /Logic club/]);
  await shot("dashboard");

  await homework.first().getByRole("link").click();
  await expect(mia).toHaveURL(`/homework/${overdue}`);
  await mia.getByLabel("Answer").fill("True and false.");
  await mia.getByRole("button", { name: "Submit" }).click();
  await expect(mia.getByText("Submitted", { exact: true })).toBeVisible();
  await mia.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Dashboard" }).click();
  await expect(homework).toHaveText([/Essay about autumn/, /Read a chapter/]);

  const read = mia.waitForResponse("**/api/rpc/chat/markRead");
  await messages.first().getByRole("link").click();
  await expect(mia).toHaveURL(/\/chats\//);
  await read;
  await mia.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Dashboard" }).click();
  await expect(messages).toHaveText([/Logic club/]);

  await changeLanguage(mia, "Mia Novak", "ru");
  await mia.setViewportSize(PHONE.viewport);
  await expect(block(mia, "Ближайший урок")).toContainText("Репетитор: Alan Turing");
  await expect(block(mia, "Нужно сделать")).toContainText("Нужны исправления");
  await shot("phone-russian");
  expect(await mia.evaluate(() => document.documentElement.scrollWidth)).toBe(PHONE.viewport.width);

  await block(mia, "Ближайший урок").getByRole("link", { name: "Войти в звонок" }).press("Enter");
  await expect(mia).toHaveURL(/\/lessons\/.+\/call$/, { timeout: PAGE_READY_MS });
});

test("a new student sees calm empty blocks, and a failed block is retried on its own", async ({
  browser,
}, testInfo) => {
  const mia = await openAs(browser, "student", "Mia Novak");
  await expect(block(mia, "Next lesson")).toContainText("No lessons ahead");
  await expect(block(mia, "Homework to do")).toContainText("All done");
  await expect(block(mia, "Unread messages")).toContainText("Everything is read");
  await expect(block(mia, "Balance")).toContainText("Your balance with each tutor");
  await mia.screenshot({ path: testInfo.outputPath("empty.png"), fullPage: true });

  await mia.route(UNFINISHED_RPC, (route) => route.fulfill({ status: 500, json: {} }));
  await mia.reload();
  const homework = block(mia, "Homework to do");
  await expect(homework.getByRole("alert")).toBeVisible({ timeout: PAGE_READY_MS });
  await expect(block(mia, "Next lesson")).toContainText("No lessons ahead");
  await expect(block(mia, "Balance")).toContainText("Your balance with each tutor");
  await mia.screenshot({ path: testInfo.outputPath("failed-block.png"), fullPage: true });

  await mia.unroute(UNFINISHED_RPC);
  await homework.getByRole("button", { name: "Try again" }).press("Enter");
  await expect(homework).toContainText("All done");
});
