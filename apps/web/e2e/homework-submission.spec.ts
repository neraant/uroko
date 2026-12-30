import { randomUUID } from "node:crypto";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { changeLanguage, createUser, fillSignIn } from "./helpers";
import { TEXT_FILE } from "./sample-files";

const PAGE_READY_MS = 15_000;
const SAVE_DRAFT_RPC = "**/api/rpc/homework/saveDraft";
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const PHOTO = {
  name: "notebook.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
};

async function openAs(
  browser: Browser,
  role: "tutor" | "student",
  name: string,
  options: Parameters<Browser["newContext"]>[0] = {},
): Promise<Page> {
  const { email } = await createUser(role, name);
  const page = await (await browser.newContext({ reducedMotion: "reduce", ...options })).newPage();
  await page.goto("/sign-in");
  await fillSignIn(page, email);
  await page.waitForURL("/dashboard");
  return page;
}

async function call<T>(page: Page, method: "GET" | "POST" | "PUT" | "PATCH", path: string, data?: object): Promise<T> {
  const response = await page.request.fetch(`/api/v1${path}`, { method, data });
  expect(response.ok(), `${method} ${path}: ${response.status()}`).toBe(true);
  return (await response.json().catch(() => null)) as T;
}

const addStudent = async (tutor: Page, name: string) =>
  (await call<{ id: string }>(tutor, "POST", "/students", { name })).id;

async function connect(tutor: Page, student: Page, studentId: string): Promise<void> {
  await call(tutor, "POST", `/students/${studentId}/invitation`, { email: null, locale: "en" });
  const { url } = await call<{ url: string }>(tutor, "GET", `/students/${studentId}/access`);
  await call(student, "POST", `/invitations/${new URL(url).pathname.split("/").pop()}/accept`);
}

const toHomework = (studentIds: string[], dueAt: Date) => ({
  title: "Essay about autumn",
  description: "Two pages about your favourite season.",
  links: [],
  fileIds: [],
  dueAt,
  groupId: null,
  studentIds,
  lessonId: null,
  isAssigned: true,
});

const inDays = (days: number) => new Date(Date.now() + days * 24 * 3_600_000);

test("a student drafts, submits, withdraws and submits late, and a classmate sees none of it", async ({
  browser,
}, testInfo) => {
  test.setTimeout(120_000);
  const shot = (page: Page, name: string) =>
    page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
  const tutor = await openAs(browser, "tutor", "Ada Lovelace");
  const leo = await openAs(browser, "student", "Leo Brown", PHONE);
  const mia = await openAs(browser, "student", "Mia Novak");
  const studentIds = [await addStudent(tutor, "Leo Brown"), await addStudent(tutor, "Mia Novak")];
  await connect(tutor, leo, studentIds[0] ?? "");
  await connect(tutor, mia, studentIds[1] ?? "");
  const { id } = await call<{ id: string }>(tutor, "POST", "/homework", toHomework(studentIds, inDays(2)));

  await leo.goto("/homework");
  await leo.getByRole("link", { name: "Essay about autumn" }).click();
  const answer = leo.getByLabel("Answer");
  await expect(leo.getByText("Your draft is saved automatically.")).toBeVisible({ timeout: PAGE_READY_MS });
  await leo.getByRole("button", { name: "Submit" }).click();
  await expect(answer).toHaveAccessibleDescription("Write an answer or attach a file.");
  await shot(leo, "empty");

  await answer.fill("Leaves are falling.");
  await expect(leo.getByText("Draft saved")).toBeVisible();

  await leo.route(SAVE_DRAFT_RPC, (route) => route.abort());
  const unsentText = `Leaves are falling. ${randomUUID()}`;
  await answer.fill(unsentText);
  await expect(leo.getByText(/^No connection\./)).toBeVisible();
  await shot(leo, "offline");
  await leo.reload();
  await expect(answer).toHaveValue(unsentText);
  await expect(leo.getByText(/^No connection\./)).toBeVisible();
  await leo.unroute(SAVE_DRAFT_RPC);
  await leo.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(leo.getByText("Draft saved")).toBeVisible();

  await leo.route(SAVE_DRAFT_RPC, (route) => route.abort());
  const phoneText = `${unsentText} From the phone.`;
  await answer.fill(phoneText);
  await expect(leo.getByText(/^No connection\./)).toBeVisible();
  await call(leo, "PUT", `/my-homework/${id}/draft`, { text: "From the laptop", fileIds: [] });
  await leo.unroute(SAVE_DRAFT_RPC);
  await leo.goto(`/homework/${id}`);
  await expect(answer).toHaveValue("From the laptop");
  await expect(leo.getByText("This browser has another version of your answer that wasn’t saved")).toBeVisible();
  await shot(leo, "two-versions");
  await leo.getByRole("button", { name: "Use it" }).click();
  await expect(answer).toHaveValue(phoneText);
  await expect(leo.getByText("Draft saved")).toBeVisible();
  await answer.fill(unsentText);

  await leo.getByLabel("Choose files or drop them here").setInputFiles(TEXT_FILE);
  await expect(leo.getByText("Take a photo")).toBeVisible();
  await leo.getByLabel("Take a photo").setInputFiles(PHOTO);
  await expect(leo.getByText("Uploaded", { exact: true })).toHaveCount(2, { timeout: PAGE_READY_MS });
  await expect(leo.getByText("Draft saved")).toBeVisible();
  await leo.reload();
  await expect(answer).toHaveValue(unsentText);
  await expect(leo.getByRole("button", { name: "notebook.png", exact: true })).toBeVisible();
  await expect(leo.getByRole("link", { name: "Vocabulary.txt" })).toBeVisible();
  await shot(leo, "draft");
  expect(await leo.evaluate(() => document.documentElement.scrollWidth)).toBe(PHONE.viewport.width);

  await leo.getByRole("button", { name: "Submit" }).click();
  await expect(leo.getByText("Submitted", { exact: true })).toBeVisible();
  await expect(leo.getByText(unsentText)).toBeVisible();
  await shot(leo, "submitted");
  const { submission } = await call<{ submission: { files: { id: string }[] } }>(leo, "GET", `/my-homework/${id}`);
  const fileUrl = `/api/files/${submission.files[0]?.id}`;
  expect((await leo.request.get(fileUrl)).status()).toBe(200);
  expect((await tutor.request.get(fileUrl)).status()).toBe(200);
  expect((await mia.request.get(fileUrl)).status()).toBe(404);

  await mia.goto(`/homework/${id}`);
  await expect(mia.getByLabel("Answer")).toHaveValue("");
  await expect(mia.getByText("Leo Brown")).toBeHidden();
  await expect(mia.getByText(unsentText)).toBeHidden();
  await shot(mia, "classmate");

  await tutor.goto("/dashboard");
  await tutor.getByRole("button", { name: "Notifications, 1 unread" }).click();
  await tutor
    .getByRole("dialog", { name: "Notifications" })
    .getByRole("link", { name: /^Homework submitted/ })
    .click();
  await expect(tutor).toHaveURL(new RegExp(`/homework/${id}\\?work=`));
  const row = (name: string) => tutor.getByRole("main").getByRole("listitem").filter({ hasText: name });
  await expect(row("Leo Brown")).toContainText("Submitted");
  await expect(row("Mia Novak")).toContainText("Assigned");
  await expect(tutor.getByRole("button", { name: /^Mark as submitted/ })).toBeHidden();
  await shot(tutor, "tutor");

  await leo.getByRole("button", { name: "Withdraw and edit" }).click();
  await expect(answer).toHaveValue(unsentText);
  await expect(leo.getByRole("button", { name: "notebook.png", exact: true })).toBeVisible();
  await call(tutor, "PATCH", `/homework/${id}`, toHomework(studentIds, inDays(-1)));
  await leo.reload();
  await expect(leo.getByText(/^The due date has passed\./)).toBeVisible();
  await leo.getByRole("button", { name: "Remove Vocabulary.txt" }).click();
  await answer.fill("The final text");
  await leo.getByRole("button", { name: "Submit" }).click();
  await expect(leo.getByText("Late", { exact: true })).toBeVisible();
  await expect(leo.getByText("The final text")).toBeVisible();
  await expect(leo.getByRole("link", { name: "Vocabulary.txt" })).toBeHidden();
  await leo.reload();
  await expect(leo.getByText("The final text")).toBeVisible();
  await leo.setViewportSize({ width: 1280, height: 720 });
  await changeLanguage(leo, "Leo Brown", "ru");
  await leo.setViewportSize(PHONE.viewport);
  await expect(leo.getByRole("button", { name: "Забрать и исправить" })).toBeVisible();
  await shot(leo, "late-russian");

  await tutor.reload();
  await expect(row("Leo Brown")).toContainText("Late");
});

test("a tutor marks the work of a student without an account as submitted and undoes it", async ({
  browser,
}, testInfo) => {
  test.setTimeout(60_000);
  const tutor = await openAs(browser, "tutor", "Ada Lovelace");
  const studentId = await addStudent(tutor, "Sofia Reed");
  const { id } = await call<{ id: string }>(tutor, "POST", "/homework", toHomework([studentId], inDays(2)));

  await tutor.goto(`/homework/${id}`);
  const row = tutor.getByRole("main").getByRole("listitem").filter({ hasText: "Sofia Reed" });
  await tutor.getByRole("button", { name: "Mark as submitted: Sofia Reed" }).click();
  await expect(row).toContainText("Submitted");
  await tutor.screenshot({ path: testInfo.outputPath("marked.png"), fullPage: true });
  await tutor.reload();
  await expect(row).toContainText("Submitted");

  await tutor.getByRole("button", { name: "Undo the mark: Sofia Reed" }).click();
  await expect(row).toContainText("Assigned");
  await expect(tutor.getByRole("button", { name: "Mark as submitted: Sofia Reed" })).toBeVisible();
  await tutor.setViewportSize({ width: 375, height: 700 });
  await tutor.screenshot({ path: testInfo.outputPath("mark-phone.png"), fullPage: true });
  expect(await tutor.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
