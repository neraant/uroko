import { randomUUID } from "node:crypto";
import { type Browser, expect, type Locator, type Page } from "@playwright/test";
import { createDatabase } from "@workspace/database/client";
import { accountTable, userTable } from "@workspace/database/schema/auth.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { getTestDatabaseUrl } from "@workspace/database/testing";
import { hashPassword } from "better-auth/crypto";
import { PASSWORD, signIn } from "./helpers";

export const MINUTE_MS = 60_000;

export const CALL_LAUNCH_OPTIONS = {
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH,
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
};

type LessonOptionsType = {
  startsInMinutes?: number;
  classmate?: { id: string; name: string };
  place?: { format: "uroko" | "meet"; meetUrl: string | null };
};

export async function createLesson({ startsInMinutes = 5, classmate, place }: LessonOptionsType = {}) {
  const { db, close } = createDatabase(getTestDatabaseUrl("app_e2e"));
  const password = await hashPassword(PASSWORD);

  async function createUser(role: "tutor" | "student", name: string) {
    const id = randomUUID();
    const email = `${role}-${id}@example.com`;
    await db.insert(userTable).values({ id, name, email, role, emailVerified: true });
    await db.insert(accountTable).values({ id, accountId: id, providerId: "credential", userId: id, password });
    return { id, email };
  }

  try {
    const tutor = await createUser("tutor", "Anna Petrova");
    const student = await createUser("student", "Mia Novak");
    const [studentId, lessonId] = [randomUUID(), randomUUID()];
    const startsAt = new Date(Date.now() + startsInMinutes * MINUTE_MS);
    await db
      .insert(studentTable)
      .values({ id: studentId, tutorId: tutor.id, userId: student.id, name: "Mia Novak", currency: "EUR" });
    const groupId = classmate ? randomUUID() : null;
    const classmateId = randomUUID();
    if (classmate && groupId) {
      await db.insert(studentTable).values({
        id: classmateId,
        tutorId: tutor.id,
        userId: classmate.id,
        name: classmate.name,
        currency: "EUR",
      });
      await db
        .insert(groupTable)
        .values({ id: groupId, tutorId: tutor.id, name: "English A2", lessonPrice: 0, currency: "EUR" });
      await db.insert(groupMemberTable).values([
        { groupId, studentId },
        { groupId, studentId: classmateId },
      ]);
    }
    await db.insert(lessonTable).values({
      id: lessonId,
      tutorId: tutor.id,
      studentId: groupId ? null : studentId,
      groupId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 60 * MINUTE_MS),
      ...(place ?? { format: "uroko" }),
      topic: "Present perfect",
    });
    const participantIds = classmate ? [studentId, classmateId] : [studentId];
    await db
      .insert(lessonParticipantTable)
      .values(participantIds.map((id) => ({ lessonId, studentId: id, price: 0, currency: "EUR" as const })));
    return { tutor, student, studentCardId: studentId, groupId, lessonId, lessonUrl: `/lessons/${lessonId}` };
  } finally {
    await close();
  }
}

export async function openAs(page: Page, email: string, url: string): Promise<void> {
  await signIn(page, email);
  await expect(page).toHaveURL("/dashboard");
  await page.goto(url);
}

export const listParticipants = (page: Page) => page.getByRole("region", { name: "In the call" }).getByRole("listitem");

export const findParticipant = (page: Page, name: string) => listParticipants(page).filter({ hasText: name });

export async function expectPlaying(media: Locator): Promise<void> {
  const readProgress = () =>
    media.evaluate((element: HTMLMediaElement) =>
      element instanceof HTMLVideoElement ? element.getVideoPlaybackQuality().totalVideoFrames : element.currentTime,
    );
  await expect(media).toBeAttached();
  const start = await readProgress();
  await expect.poll(readProgress, { timeout: 10_000 }).toBeGreaterThan(start);
}

export async function enterCall(page: Page, email: string, lessonUrl: string): Promise<void> {
  await openAs(page, email, `${lessonUrl}/call`);
  await joinButton(page).click();
  await expect(page.getByRole("group", { name: "Call controls" })).toBeVisible();
}

export async function startCall(browser: Browser, options?: LessonOptionsType) {
  const lesson = await createLesson(options);
  const tutorContext = await browser.newContext();
  const [tutorPage, studentPage] = await Promise.all([tutorContext.newPage(), browser.newPage()]);
  await enterCall(tutorPage, lesson.tutor.email, lesson.lessonUrl);
  await enterCall(studentPage, lesson.student.email, lesson.lessonUrl);
  await expect(findParticipant(tutorPage, "Mia Novak")).toBeVisible();
  return { ...lesson, tutorContext, tutorPage, studentPage };
}

export const joinButton = (page: Page) => page.getByRole("button", { name: "Join the call" });

export const markElement = (media: Locator) => media.evaluate((element) => void (element.dataset.marked = "yes"));
