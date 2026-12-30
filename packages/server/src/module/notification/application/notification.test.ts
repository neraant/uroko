import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRouterClient } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { LessonFormat } from "@workspace/contract/lesson/lesson.schema";
import { RepeatEnd } from "@workspace/contract/lesson/lesson-series.schema";
import { NotificationErrorCode } from "@workspace/contract/notification/notification.error-code";
import { type NotificationContentType, NotificationType } from "@workspace/contract/notification/notification.schema";
import { Locale } from "@workspace/contract/shared/locale.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevEmail, type DevEmailType } from "#src/shared/service/email/email.dev.adapter";
import { createDevRealtime } from "#src/shared/service/realtime/realtime.dev.adapter";

const BASE_URL = "http://localhost:3000";
const HOUR_MS = 3_600_000;
const LESSON_ID = randomUUID();

const at = (value: string) => new Date(value);
const fromNow = (hours: number) => new Date(Date.now() + hours * HOUR_MS);

const homeworkGiven = (title = "Essay"): NotificationContentType => ({
  type: NotificationType.HomeworkAssigned,
  data: { homework: { id: randomUUID(), title, tutorName: "Anna" }, dueAt: null },
});
const lessonCreated = (startsAt: Date): NotificationContentType => ({
  type: NotificationType.LessonChanged,
  data: {
    change: "created",
    series: null,
    lesson: {
      id: LESSON_ID,
      tutorName: "Anna",
      studentName: "Mia",
      groupName: null,
      topic: null,
      startsAt,
      endsAt: new Date(startsAt.getTime() + HOUR_MS),
    },
  },
});

describe("notifications", () => {
  const logger = createLogger("silent");
  const realtime = createDevRealtime(logger);
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;
  let mail: DevEmailType;
  let tutor: ActorType;
  let mia: ActorType;
  let miaCard: string;

  beforeAll(async () => {
    database = await createTestDatabase();
  });

  afterAll(async () => {
    await database.drop();
  });

  beforeEach(async () => {
    const dataDir = await mkdtemp(join(tmpdir(), "notification-"));
    mail = createDevEmail({ dataDir, baseUrl: BASE_URL });
    app = createTestApp(database.db, { email: mail, realtime });
    tutor = await addUser(UserRole.Tutor);
    mia = await addUser(UserRole.Student);
    miaCard = await addCard(tutor, mia);

    return () => rm(dataDir, { recursive: true });
  });

  async function addUser(role: ActorType["role"]): Promise<ActorType> {
    const userId = randomUUID();
    const user = { name: role, email: `${userId}@example.com`, role };
    await database.db.insert(userTable).values({ id: userId, ...user });
    return { userId, ...user };
  }

  async function addCard({ userId: tutorId }: ActorType, { userId }: ActorType): Promise<string> {
    const id = randomUUID();
    await database.db.insert(studentTable).values({ id, tutorId, userId, name: "Mia", currency: "EUR" });
    return id;
  }

  const as = (actor: ActorType, workspace = actor) =>
    createRouterClient(app.modules.notification.router, {
      context: { headers: new Headers(), logger, openScope: () => Promise.resolve({ actor, workspace }) },
    });

  async function notify(
    content: NotificationContentType,
    { user = mia, studentId = miaCard, uniqueKey = `event:${randomUUID()}` } = {},
  ): Promise<void> {
    await database.db.transaction((tx) =>
      app.modules.notification.api.notify(tx, { ...content, userId: user.userId, studentId, uniqueKey }),
    );
  }

  async function readMail(user = mia) {
    await app.jobs.outbox();
    return mail.mailbox.list({ to: user.email });
  }

  const readTitles = async (user = mia) => (await as(user).list({})).items.map(({ title }) => title);

  it("puts an event into the center and the mailbox, in the language and time zone of the recipient", async () => {
    await createRouterClient(app.modules.profile.router, {
      context: { headers: new Headers(), logger, openScope: () => Promise.resolve({ actor: mia, workspace: mia }) },
    }).update({ locale: Locale.Ru, timeZone: "Asia/Tokyo" });

    await notify(lessonCreated(at("2099-01-15T20:00:00Z")));

    const [item] = (await as(mia).list({})).items;
    expect(item).toMatchObject({ title: "Новый урок: Anna", path: `/lessons/${LESSON_ID}`, isRead: false });
    expect(item?.paragraphs[0]).toMatch(/16 января.*05:00/);
    const [email] = await readMail();
    expect(email?.subject).toBe("Новый урок: Anna");
    expect(email?.text).toMatch(/16 января.*05:00/);
    expect(email?.text).toContain(`${BASE_URL}/lessons/${LESSON_ID}`);
    expect(await readTitles(tutor)).toEqual([]);
  });

  it("delivers an event once, even when it is reported twice at the same time", async () => {
    const uniqueKey = "homework:1";
    await Promise.all([1, 2, 3].map(() => notify(homeworkGiven(), { uniqueKey })));
    await notify(homeworkGiven(), { uniqueKey });

    expect(await readTitles()).toHaveLength(1);
    expect(await readMail()).toHaveLength(1);
  });

  it("sends one email about a new series, and another one about a second series at the same time", async () => {
    const createSeries = () =>
      app.lessonsAs(tutor).createSeries({
        audience: { studentId: miaCard },
        isoWeekdays: [1, 3],
        intervalWeeks: 1,
        startDate: fromNow(48).toISOString().slice(0, 10),
        startTime: "18:00",
        timeZone: "UTC",
        end: { kind: RepeatEnd.Count, count: 6 },
        durationMinutes: 60,
        format: LessonFormat.InPerson,
        meetUrl: null,
        price: 20_00,
        topic: null,
      });

    await createSeries();
    expect((await readMail()).map(({ subject }) => subject)).toEqual(["New recurring lessons: tutor"]);
    await createSeries();
    expect(await readMail()).toHaveLength(2);
    expect(await readTitles()).toHaveLength(2);
  });

  it("does not notify a student without an account about a lesson", async () => {
    const studentId = randomUUID();
    const card = { id: studentId, tutorId: tutor.userId, name: "Leo", email: "leo@example.com" };
    await database.db.insert(studentTable).values({ ...card, currency: "EUR" });

    await app.lessonsAs(tutor).create({
      studentId,
      groupId: null,
      startsAt: fromNow(48),
      durationMinutes: 60,
      price: 20_00,
      format: LessonFormat.InPerson,
    });
    await app.jobs.outbox();

    expect(await mail.mailbox.list({})).toEqual([]);
  });

  it("delivers nothing when the change behind the event is rolled back", async () => {
    const work = database.db.transaction(async (tx) => {
      const event = { ...homeworkGiven(), userId: mia.userId, studentId: miaCard, uniqueKey: "rolled-back" };
      await app.modules.notification.api.notify(tx, event);
      throw new Error("rolled back");
    });
    await expect(work).rejects.toThrow("rolled back");

    expect(await readTitles()).toEqual([]);
    expect(await readMail()).toEqual([]);
  });

  it("keeps an event in the center when its email is turned off, and sends the other types", async () => {
    await as(mia).setEmailSwitch({ type: NotificationType.HomeworkAssigned, isEnabled: false });

    await notify(homeworkGiven());
    await notify(lessonCreated(fromNow(48)));

    expect(await readTitles()).toEqual(["New lesson: Anna", "New homework: Essay"]);
    expect((await readMail()).map(({ subject }) => subject)).toEqual(["New lesson: Anna"]);

    await as(mia).setEmailSwitch({ type: NotificationType.HomeworkAssigned, isEnabled: true });
    await notify(homeworkGiven("Poem"));
    expect((await readMail())[0]?.subject).toBe("New homework: Poem");
  });

  it("does not email about a lesson that started before the email could be sent", async () => {
    await notify(lessonCreated(fromNow(-1)));

    expect(await readMail()).toEqual([]);
    expect(await readTitles()).toHaveLength(1);
  });

  it("hides the events of a tutor who disconnected the student and does not email them", async () => {
    const otherTutor = await addUser(UserRole.Tutor);
    const otherCard = await addCard(otherTutor, mia);
    await notify(homeworkGiven("Kept"), { studentId: otherCard });
    await notify(homeworkGiven("Hidden"));
    await database.db.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, miaCard));

    expect(await readTitles()).toEqual(["New homework: Kept"]);
    expect(await as(mia).countUnread()).toEqual({ count: 1 });
    expect((await readMail()).map(({ subject }) => subject)).toEqual(["New homework: Kept"]);
  });

  it("offers each role its own events and refuses the others", async () => {
    const types = async (user: ActorType) => (await as(user).listEmailSwitches()).items.map(({ type }) => type);

    expect(await types(tutor)).toEqual(["lessonReminder", "homeworkSubmitted", "chatUnread"]);
    expect(await types(mia)).not.toContain(NotificationType.HomeworkSubmitted);
    await expect(
      as(tutor).setEmailSwitch({ type: NotificationType.PaymentReminder, isEnabled: false }),
    ).rejects.toMatchObject({ data: { code: NotificationErrorCode.TypeUnavailable } });
  });

  it("marks one or all as read, but not those that came after the screen was loaded", async () => {
    for (const title of ["First", "Second", "Third"]) {
      await notify(homeworkGiven(title));
    }
    const { items } = await as(mia).list({});
    const [third, second, first] = items;

    await as(mia).markRead({ id: first?.id ?? "" });
    expect(await as(mia).countUnread()).toEqual({ count: 2 });
    await as(mia).markAllRead({ until: second?.createdAt ?? new Date() });

    const unread = (await as(mia).list({})).items.filter(({ isRead }) => !isRead);
    expect(unread.map(({ id }) => id)).toEqual([third?.id]);
  });

  it("does not let another user read or mark a notification", async () => {
    const otherStudent = await addUser(UserRole.Student);
    await notify(homeworkGiven());
    const id = (await as(mia).list({})).items[0]?.id ?? "";

    expect(await readTitles(otherStudent)).toEqual([]);
    await expect(as(otherStudent).markRead({ id })).rejects.toMatchObject({
      data: { code: NotificationErrorCode.NotFound },
    });
    await as(otherStudent).markAllRead({ until: fromNow(1) });
    expect(await as(mia).countUnread()).toEqual({ count: 1 });
  });

  it("shows an admin the notifications of a user without marking them as read", async () => {
    const admin = await addUser(UserRole.Admin);
    await notify(homeworkGiven());
    const { items } = await as(admin, mia).list({});
    expect(items).toHaveLength(1);

    await as(admin, mia).markRead({ id: items[0]?.id ?? "" });
    await as(admin, mia).markAllRead({ until: fromNow(1) });

    expect(await as(mia).countUnread()).toEqual({ count: 1 });
  });

  it("continues the list after the last item of a page", async () => {
    for (const title of ["First", "Second", "Third"]) {
      await notify(homeworkGiven(title));
    }

    const firstPage = await as(mia).list({ limit: 2 });
    const secondPage = await as(mia).list({ limit: 2, cursor: firstPage.nextCursor ?? "" });

    const titles = [...firstPage.items, ...secondPage.items].map(({ title }) => title);
    expect(titles).toEqual(["New homework: Third", "New homework: Second", "New homework: First"]);
    expect(secondPage.nextCursor).toBeNull();
  });

  it("tells the open pages of the recipient once per change, after it is saved", async () => {
    const seen: Promise<number>[] = [];
    const subscription = await realtime.subscribe({
      channel: `user:${mia.userId}`,
      onEvent: () =>
        seen.push(
          as(mia)
            .countUnread()
            .then(({ count }) => count),
        ),
      onInterrupted: () => undefined,
    });

    await database.db.transaction(async (tx) => {
      for (const uniqueKey of ["a", "b"]) {
        const event = { ...homeworkGiven(), userId: mia.userId, studentId: miaCard, uniqueKey };
        await app.modules.notification.api.notify(tx, event);
      }
    });
    await subscription.unsubscribe();

    expect(await Promise.all(seen)).toEqual([2]);
  });
});
