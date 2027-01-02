import { randomUUID } from "node:crypto";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { studentTable } from "@workspace/database/schema/student.schema";
import { changeLanguage, createUser, signIn, signUp, waitForForm, withDatabase } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("the calendar switches between day, week, month and list and keeps the place after a reload", async ({
  page,
}, testInfo) => {
  await signUp(page);
  await page.goto("/calendar?view=week&date=2027-03-10");
  const title = page.getByRole("heading", { level: 2 });
  const view = (name: string) => page.getByRole("tab", { name });
  await expect(view("Week")).toHaveAttribute("aria-selected", "true");
  await expect(title).toHaveText(/^Mar 7\s–\s13, 2027$/);
  await page.screenshot({ path: testInfo.outputPath("week.png") });

  await page.getByRole("button", { name: "Forward" }).click();
  await expect(title).toHaveText(/^Mar 14\s–\s20, 2027$/);

  await view("Month").click();
  await expect(title).toHaveText("March 2027");
  await page.screenshot({ path: testInfo.outputPath("month.png") });

  await page.getByRole("link", { name: "March 18, 2027" }).click();
  await expect(view("Day")).toHaveAttribute("aria-selected", "true");
  await expect(title).toHaveText("March 18, 2027");
  await page.screenshot({ path: testInfo.outputPath("day.png") });

  await page.reload();
  await expect(title).toHaveText("March 18, 2027");

  await view("Day").press("ArrowLeft");
  await view("List").press("Enter");
  await expect(page.getByRole("heading", { name: "Not a single lesson in sight" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("list.png") });

  await page.getByRole("button", { name: "Today" }).click();
  await expect(page.getByRole("button", { name: "Today" })).toBeDisabled();
});

test("on a phone in Russian the calendar opens on today", async ({ page }, testInfo) => {
  const { name } = await signUp(page);
  await changeLanguage(page, name, "ru");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/calendar");

  await expect(page.getByRole("tab", { name: "День" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "Сегодня" })).toBeDisabled();
  await expect(page.getByRole("rowheader", { name: "По часам" })).toBeAttached();
  await page.screenshot({ path: testInfo.outputPath("phone-day.png") });
  await page.getByRole("tab", { name: "Месяц" }).click();
  await expect(page.getByRole("columnheader").first()).toContainText("понедельник");
  await page.screenshot({ path: testInfo.outputPath("phone-month.png") });
});

async function holdRequests(page: Page, url: RegExp): Promise<VoidFunction> {
  let release: VoidFunction = () => undefined;
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(url, async (route) => {
    await released;
    await route.continue();
  });
  return () => release();
}

test("a menu click made while the calendar is opening is not lost", async ({ page }) => {
  await signUp(page);
  const openStudents = await holdRequests(page, /\/students\?_rsc=/);
  const openCalendar = await holdRequests(page, /\/api\/rpc\/lesson\/calendar/);

  await page.getByRole("link", { name: "Calendar", exact: true }).click();
  await expect(page).toHaveURL(/\/calendar/);
  await page.getByRole("link", { name: "Students", exact: true }).click();
  openCalendar();
  await expect(page.getByRole("button", { name: "Forward" })).toBeVisible();
  openStudents();

  await expect(page).toHaveURL("/students");
  await expect(page.getByRole("heading", { level: 1, name: "Students" })).toBeVisible();
});

async function addStudent(tutorId: string, userId: string): Promise<string> {
  const id = randomUUID();
  await withDatabase(async (db) => {
    await db.insert(studentTable).values({
      id,
      tutorId,
      userId,
      name: "Mia Novak",
      lessonPrice: 25_00,
      currency: "EUR",
    });
  });
  return id;
}

async function dayTimePoint(page: Page, date: string, time: string): Promise<{ x: number; y: number }> {
  const column = page.locator(`[role='cell'][data-date='${date}']`);
  const lane = page.locator(`[data-time='${time}']`).last();
  await lane.scrollIntoViewIfNeeded();
  const columnBox = await column.boundingBox();
  const laneBox = await lane.boundingBox();
  if (columnBox === null || laneBox === null) {
    throw new Error(`The calendar has no ${time} on ${date}`);
  }
  return { x: columnBox.x + columnBox.width / 2, y: laneBox.y + laneBox.height / 2 };
}

async function clickDayTime(page: Page, date: string, time: string): Promise<void> {
  const point = await dayTimePoint(page, date, time);
  await page.mouse.click(point.x, point.y);
}

async function dragToDayTime(page: Page, source: Locator, date: string, time: string): Promise<void> {
  const column = page.locator(`[role='cell'][data-date='${date}']`);
  const point = await dayTimePoint(page, date, time);
  const columnBox = await column.boundingBox();
  if (columnBox === null) {
    throw new Error(`The calendar has no day ${date}`);
  }
  await source.dragTo(column, {
    targetPosition: { x: point.x - columnBox.x, y: point.y - columnBox.y },
  });
}

test("a tutor creates a lesson by clicking a free time", async ({ page }, testInfo) => {
  const tutor = await createUser("tutor", "Anna Petrova");
  const student = await createUser("student", "Mia Novak");
  await addStudent(tutor.id, student.id);
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");

  await page.goto("/calendar?view=day&date=2027-03-10");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("March 10, 2027");
  await clickDayTime(page, "2027-03-10", "10:00:00");
  await expect(page).toHaveURL(/\/lessons\/new\?/);
  await waitForForm(page);
  await expect(page.getByLabel("Date", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Start", { exact: true })).not.toHaveValue("");
  await page.screenshot({ path: testInfo.outputPath("create-from-click.png"), fullPage: true });

  await page.getByLabel("Student or group").fill("Mia Novak");
  await page.getByRole("option", { name: "Mia Novak" }).click();
  await page.getByRole("button", { name: "Create lesson" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mia Novak" })).toBeVisible();

  await page.goto("/calendar?view=day&date=2027-03-10");
  await expect(page.getByRole("link", { name: /Mia Novak/ })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("created-on-calendar.png") });
});

test("a tutor moves a lesson by dragging it", async ({ page }, testInfo) => {
  const tutor = await createUser("tutor", "Anna Petrova");
  const student = await createUser("student", "Mia Novak");
  const studentId = await addStudent(tutor.id, student.id);
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");

  const created = await page.request.post("/api/v1/lessons", {
    data: {
      studentId,
      groupId: null,
      startsAt: "2027-03-10T10:00:00.000Z",
      durationMinutes: 60,
      price: 2500,
      format: "in_person",
    },
  });
  expect(created.ok()).toBeTruthy();
  const { id } = (await created.json()) as { id: string };

  await page.goto("/calendar?view=day&date=2027-03-10");
  const lesson = page.getByRole("link", { name: /Mia Novak/ }).first();
  await expect(lesson).toBeVisible();
  const before = await lesson.innerText();
  await page.screenshot({ path: testInfo.outputPath("before-drag.png") });
  await dragToDayTime(page, lesson, "2027-03-10", "14:00:00");
  await expect(async () => {
    const moved = await page.request.get(`/api/v1/lessons/${id}`);
    expect(moved.ok()).toBeTruthy();
    const body = (await moved.json()) as { startsAt: string };
    expect(new Date(body.startsAt).getTime()).not.toBe(Date.parse("2027-03-10T10:00:00.000Z"));
  }).toPass();

  await page.reload();
  const movedLesson = page.getByRole("link", { name: /Mia Novak/ }).first();
  await expect(movedLesson).toBeVisible();
  await expect(movedLesson).not.toHaveText(before);
  await movedLesson.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("after-drag.png") });
});
