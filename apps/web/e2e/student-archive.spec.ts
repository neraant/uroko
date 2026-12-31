import { expect, type Page, test } from "@playwright/test";
import { changeLanguage } from "./helpers";
import { addStudent, call, connect, inDays, openAs, PHONE, toHomework } from "./homework-helpers";

const planLesson = async (tutor: Page, audience: { studentId?: string; groupId?: string }, startsAt: Date) =>
  (
    await call<{ id: string }>(tutor, "POST", "/lessons", {
      studentId: null,
      groupId: null,
      ...audience,
      startsAt,
      durationMinutes: 60,
      price: 25_00,
      format: "in_person",
    })
  ).id;

const readStatus = async (tutor: Page, id: string) =>
  (await call<{ status: string }>(tutor, "GET", `/lessons/${id}`)).status;

async function openChat(page: Page, name: string) {
  await page.goto("/chats");
  await page.getByRole("main").getByRole("link", { name }).click();
  await page.waitForURL(/\/chats\/.+/);
}

async function chooseStatus(page: Page, name: string) {
  await page.getByRole("combobox", { name: "Status" }).click();
  await page.getByRole("option", { name }).click();
}

test("a tutor archives a student with a debt, cancels their lessons, and restores them with the history", async ({
  browser,
}, testInfo) => {
  test.setTimeout(120_000);
  const tutor = await openAs(browser, "tutor", "Anna Petrova");
  const student = await openAs(browser, "student", "Mia Novak");
  const [mia, leo] = [await addStudent(tutor, "Mia Novak"), await addStudent(tutor, "Leo Weber")];
  await connect(tutor, student, mia);
  const group = await call<{ id: string }>(tutor, "POST", "/groups", {
    name: "English A2",
    subject: null,
    lessonPrice: 15_00,
    currency: "USD",
    members: [mia, leo].map((studentId) => ({ studentId, lessonPrice: null })),
  });
  const past = await planLesson(tutor, { studentId: mia }, inDays(-2));
  const next = await planLesson(tutor, { studentId: mia }, inDays(2));
  const shared = await planLesson(tutor, { groupId: group.id }, inDays(3));
  const homework = await call<{ id: string }>(tutor, "POST", "/homework", toHomework([mia], inDays(3)));

  await openChat(student, "Anna Petrova");
  await expect(student.getByRole("textbox", { name: "Message" })).toBeVisible();

  await tutor.goto(`/students/${mia}/lessons`);
  await expect(tutor.getByRole("link", { name: "New lesson" })).toBeVisible();
  await tutor.getByRole("button", { name: "Archive" }).click();
  const dialog = tutor.getByRole("dialog", { name: "Archive Mia Novak?" });
  await expect(dialog.getByRole("checkbox", { name: "Cancel 2 upcoming lessons" })).toBeChecked();
  await tutor.screenshot({ path: testInfo.outputPath("archive.png") });
  await dialog.getByRole("button", { name: "Move to archive" }).click();

  await expect(tutor.getByText(/^In the archive since/)).toBeVisible();
  await expect(dialog).toBeHidden();
  await expect(tutor.getByRole("button", { name: "Archive" })).toHaveCount(0);
  await expect(tutor.getByRole("link", { name: "New lesson" })).toHaveCount(0);
  await tutor.screenshot({ path: testInfo.outputPath("archived-card.png"), fullPage: true });
  expect(await Promise.all([past, next, shared].map((id) => readStatus(tutor, id)))).toEqual([
    "completed",
    "cancelled",
    "scheduled",
  ]);

  await expect(student.getByText("You can read this chat but not write in it")).toBeVisible();
  await expect(student.getByRole("textbox", { name: "Message" })).toHaveCount(0);
  await student.goto(`/homework/${homework.id}`);
  await expect(student.getByText("Two pages about your favourite season.")).toBeVisible();
  await expect(student.getByRole("button", { name: /submit/i })).toHaveCount(0);
  await student.screenshot({ path: testInfo.outputPath("student-homework.png"), fullPage: true });
  await student.goto(`/lessons/${past}`);
  await expect(student.getByRole("heading", { level: 1 })).toBeVisible();

  await tutor.goto("/students");
  const students = tutor.getByRole("main").getByRole("listitem");
  await expect(students).toHaveCount(1);
  await expect(students).toContainText("Leo Weber");
  await chooseStatus(tutor, "Archived");
  await expect(students).toContainText("Mia Novak");
  await expect(students).toContainText("$25");
  await tutor.screenshot({ path: testInfo.outputPath("archive-list.png"), fullPage: true });

  await students.getByRole("link").click();
  await tutor.getByRole("button", { name: "Restore" }).click();
  await expect(tutor.getByText("The student is active again")).toBeVisible();
  await expect(tutor.getByRole("button", { name: "Archive" })).toBeVisible();
  await expect(tutor.getByRole("link", { name: "New lesson" })).toBeVisible();
  await tutor.screenshot({ path: testInfo.outputPath("restored.png"), fullPage: true });
  await tutor.goto("/students");
  await expect(students).toHaveCount(2);
  await expect(students.filter({ hasText: "Mia Novak" })).toContainText("$25");
  expect(await call(tutor, "GET", `/students/${mia}/upcoming-lessons`)).toEqual({ individual: 0, group: 1 });

  await openChat(student, "Anna Petrova");
  await expect(student.getByRole("textbox", { name: "Message" })).toBeVisible();
});

test("the lessons stay when the tutor keeps them, and a failure is explained", async ({ browser }, testInfo) => {
  test.setTimeout(60_000);
  const tutor = await openAs(browser, "tutor", "Anna Petrova");
  const mia = await addStudent(tutor, "Mia Novak");
  const next = await planLesson(tutor, { studentId: mia }, inDays(2));
  await tutor.goto(`/students/${mia}/lessons`);

  await tutor.getByRole("button", { name: "Archive" }).click();
  await tutor.getByRole("checkbox", { name: "Cancel 1 upcoming lesson" }).click();
  await tutor.route("**/api/rpc/student/archive", (route) => route.fulfill({ status: 500, json: {} }));
  await tutor.getByRole("button", { name: "Move to archive" }).click();
  await expect(tutor.getByRole("dialog").getByRole("alert")).toContainText("Something went wrong");
  await tutor.screenshot({ path: testInfo.outputPath("archive-error.png") });

  await tutor.unroute("**/api/rpc/student/archive");
  await tutor.getByRole("button", { name: "Move to archive" }).click();
  await expect(tutor.getByText(/^In the archive since/)).toBeVisible();
  expect(await readStatus(tutor, next)).toBe("scheduled");
});

test("a student without lessons is archived with a keyboard on a phone in Russian", async ({ browser }, testInfo) => {
  const tutor = await openAs(browser, "tutor", "Anna Petrova");
  const mia = await addStudent(tutor, "Мия Новак");
  await changeLanguage(tutor, "Anna Petrova", "ru");
  await tutor.setViewportSize(PHONE.viewport);
  await tutor.goto(`/students/${mia}/lessons`);

  await tutor.getByRole("button", { name: "В архив" }).press("Enter");
  const dialog = tutor.getByRole("dialog", { name: "Перенести в архив: Мия Новак?" });
  await expect(dialog.getByRole("button", { name: "Перенести в архив" })).toBeVisible();
  await expect(dialog.getByRole("checkbox")).toHaveCount(0);
  await tutor.screenshot({ path: testInfo.outputPath("phone-dialog-ru.png") });
  await dialog.getByRole("button", { name: "Перенести в архив" }).press("Enter");
  await expect(tutor.getByText(/^В архиве с/)).toBeVisible();
  await tutor.screenshot({ path: testInfo.outputPath("phone-archived-ru.png"), fullPage: true });

  await tutor.getByRole("button", { name: "Вернуть из архива" }).press("Enter");
  await expect(tutor.getByText("Ученик снова активен")).toBeVisible();
});
