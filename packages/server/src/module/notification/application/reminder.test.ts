import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRouterClient } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { LessonFormat, type LessonFormatType } from "@workspace/contract/lesson/lesson.schema";
import { ChangeScope } from "@workspace/contract/lesson/lesson-series.schema";
import { NotificationType } from "@workspace/contract/notification/notification.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { chatMemberTable, chatTable, messageTable } from "@workspace/database/schema/chat.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { homeworkTable, homeworkWorkTable } from "@workspace/database/schema/homework.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import { outboxTable } from "@workspace/database/schema/outbox.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevEmail, type DevEmailType } from "#src/shared/service/email/email.dev.adapter";

const BASE_URL = "http://localhost:3000";
const MINUTE_MS = 60_000;
const HOUR = 60;
const DAY = 24 * HOUR;

const inMinutes = (minutes: number) => new Date(Date.now() + minutes * MINUTE_MS);

describe("timed reminders", () => {
  const logger = createLogger("silent");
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
    const dataDir = await mkdtemp(join(tmpdir(), "reminder-"));
    mail = createDevEmail({ dataDir, baseUrl: BASE_URL });
    app = createTestApp(database.db, { email: mail });
    await database.db.delete(outboxTable);
    await database.db.delete(messageTable);
    await database.db.delete(homeworkTable);
    await database.db.delete(lessonTable);
    tutor = await addUser(UserRole.Tutor, "Anna");
    mia = await addUser(UserRole.Student, "Mia");
    miaCard = await addCard(mia);

    return () => rm(dataDir, { recursive: true });
  });

  async function addUser(role: ActorType["role"], name: string): Promise<ActorType> {
    const userId = randomUUID();
    const user = { name, email: `${userId}@example.com`, role };
    await database.db.insert(userTable).values({ id: userId, ...user });
    return { userId, ...user };
  }

  async function addCard(user: ActorType | null, owner = tutor): Promise<string> {
    const id = randomUUID();
    const card = { id, tutorId: owner.userId, userId: user?.userId, name: user?.name ?? "Leo", currency: "EUR" };
    await database.db.insert(studentTable).values(card);
    return id;
  }

  async function addGroup(studentIds: string[]): Promise<string> {
    const id = randomUUID();
    const group = { id, tutorId: tutor.userId, name: "English B2", lessonPrice: 10_00, currency: "EUR" };
    await database.db.insert(groupTable).values(group);
    await database.db.insert(groupMemberTable).values(studentIds.map((studentId) => ({ groupId: id, studentId })));
    return id;
  }

  const context = (actor: ActorType) => ({
    context: { headers: new Headers(), logger, openScope: () => Promise.resolve({ actor, workspace: actor }) },
  });
  const homeworkAs = (actor: ActorType) => createRouterClient(app.modules.homework.router, context(actor));
  const chatAs = (actor: ActorType) => createRouterClient(app.modules.chat.router, context(actor));
  const centerOf = (actor: ActorType) => createRouterClient(app.modules.notification.router, context(actor));

  async function createLesson(
    startsAt: Date,
    { groupId = null, format = LessonFormat.Uroko }: { groupId?: string | null; format?: LessonFormatType } = {},
  ): Promise<string> {
    const audience = groupId ? { studentId: null, groupId } : { studentId: miaCard, groupId: null };
    const lesson = { ...audience, startsAt, durationMinutes: 60, price: 20_00, format };
    return (await app.lessonsAs(tutor).create(lesson)).id;
  }

  const moveLesson = (id: string, startsAt: Date) =>
    app.lessonsAs(tutor).move({ id, scope: ChangeScope.Lesson, startsAt, durationMinutes: 60 });

  async function giveHomework(dueAt: Date | null, { isAssigned = true, studentIds = [miaCard] } = {}): Promise<string> {
    const content = { title: "Essay", description: "", links: [], fileIds: [], dueAt };
    const audience = { groupId: null, lessonId: null, studentIds, isAssigned };
    return (await homeworkAs(tutor).create({ ...content, ...audience })).id;
  }

  async function openChat(student: ActorType, studentId: string, owner = tutor): Promise<string> {
    const id = randomUUID();
    await database.db.insert(chatTable).values({ id, tutorId: owner.userId, studentId });
    await database.db
      .insert(chatMemberTable)
      .values([owner, student].map(({ userId }) => ({ chatId: id, userId, createdAt: inMinutes(-7 * DAY) })));
    return id;
  }

  const send = (author: ActorType, chatId: string, text = "Hello") =>
    chatAs(author).send({ id: chatId, messageId: randomUUID(), text, fileIds: [] });

  async function age(ms: number): Promise<void> {
    for (const { id, createdAt } of await database.db.select().from(messageTable)) {
      const older = new Date(createdAt.getTime() - ms);
      await database.db.update(messageTable).set({ createdAt: older }).where(eq(messageTable.id, id));
    }
  }

  async function sweep(minutes = 0): Promise<void> {
    for (const step of app.modules.notification.sweep) {
      await step.run(inMinutes(minutes));
    }
  }

  async function findNextDue(): Promise<Date | null> {
    const due = await Promise.all(
      app.modules.notification.sweep.map((step) => step.nextDue(inMinutes(-1), inMinutes(30))),
    );
    return due.find((moment) => moment !== null) ?? null;
  }

  async function readMail(user: ActorType) {
    await app.jobs.outbox();
    return mail.mailbox.list({ to: user.email });
  }

  const isReminder = ({ subject }: { subject: string }) => /^(Lesson in|Homework due|\d+ unread)/.test(subject);
  const readReminders = async (user: ActorType) =>
    (await readMail(user))
      .filter(isReminder)
      .map(({ subject }) => subject)
      .toReversed();
  const readCenter = async (user: ActorType) =>
    (await centerOf(user).list({})).items
      .map(({ title }) => title)
      .filter((subject) => isReminder({ subject }))
      .toReversed();

  describe("about a lesson", () => {
    it("reach the tutor and the student 24 hours and 1 hour before, each time once", async () => {
      await createLesson(inMinutes(2 * DAY));

      await sweep(DAY - 1);
      expect(await readReminders(mia)).toEqual([]);
      await sweep(DAY + 1);
      await sweep(DAY + 30);
      expect(await readReminders(mia)).toEqual(["Lesson in 24 hours: Anna"]);
      await sweep(2 * DAY - HOUR - 1);
      expect(await readReminders(mia)).toHaveLength(1);
      await sweep(2 * DAY - HOUR + 1);
      await sweep(2 * DAY - 1);

      expect(await readReminders(mia)).toEqual(["Lesson in 24 hours: Anna", "Lesson in 1 hour: Anna"]);
      expect(await readReminders(tutor)).toEqual(["Lesson in 24 hours: Mia", "Lesson in 1 hour: Mia"]);
    });

    it("arrive once when two sweeps run at the same time", async () => {
      await createLesson(inMinutes(80));

      await Promise.all([sweep(21), sweep(21), sweep(22)]);

      expect(await readReminders(mia)).toEqual(["Lesson in 1 hour: Anna"]);
      expect(await readCenter(tutor)).toEqual(["Lesson in 1 hour: Mia"]);
    });

    it("wake the sweep in time for a lesson created 80 minutes ahead, which gets only the one-hour reminder", async () => {
      const startsAt = inMinutes(80);
      await createLesson(startsAt);

      const rows = await database.db.select().from(outboxTable).where(eq(outboxTable.kind, "sweep"));
      const dueAt = startsAt.getTime() - HOUR * MINUTE_MS;
      expect(rows).toHaveLength(1);
      expect(rows[0]?.runAt.getTime()).toBeGreaterThanOrEqual(dueAt);
      expect(rows[0]?.runAt.getTime()).toBeLessThan(dueAt + MINUTE_MS);

      await sweep(0);
      expect(await readReminders(mia)).toEqual([]);
      await sweep(21);
      expect(await readReminders(mia)).toEqual(["Lesson in 1 hour: Anna"]);
    });

    it("are found even if an overdue one was never sent", async () => {
      await createLesson(inMinutes(30));
      const startsAt = inMinutes(75);
      await createLesson(startsAt);

      expect(await findNextDue()).toEqual(new Date(startsAt.getTime() - HOUR * MINUTE_MS));
    });

    it("lead to the call an hour before a call in Uroko, and to the lesson otherwise", async () => {
      const call = await createLesson(inMinutes(80));
      const inPerson = await createLesson(inMinutes(200), { format: LessonFormat.InPerson });
      const early = await createLesson(inMinutes(2 * DAY));

      await sweep(21);
      await sweep(141);
      await sweep(DAY + 1);

      const links = (await readMail(mia)).filter(isReminder).map(({ text }) => /https?:\/\/\S+/.exec(text)?.[0]);
      expect(links.toReversed()).toEqual([
        `${BASE_URL}/lessons/${call}/call`,
        `${BASE_URL}/lessons/${inPerson}`,
        `${BASE_URL}/lessons/${early}`,
      ]);
    });

    it("name the group and reach only its active students with an account", async () => {
      const zoe = await addUser(UserRole.Student, "Zoe");
      const zoeCard = await addCard(zoe);
      const groupId = await addGroup([miaCard, zoeCard, await addCard(null)]);
      await createLesson(inMinutes(80), { groupId });
      await database.db.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, zoeCard));

      await sweep(21);

      expect(await readReminders(tutor)).toEqual(["Lesson in 1 hour: English B2"]);
      expect(await readReminders(mia)).toEqual(["Lesson in 1 hour: English B2"]);
      expect(await readReminders(zoe)).toEqual([]);
    });

    it("follow a moved lesson: nothing at the old time, both at the new one", async () => {
      const id = await createLesson(inMinutes(2 * DAY));
      await moveLesson(id, inMinutes(4 * DAY));

      await sweep(DAY + 1);
      await sweep(2 * DAY - HOUR + 1);
      expect(await readCenter(mia)).toEqual([]);

      await sweep(3 * DAY + 1);
      await sweep(4 * DAY - HOUR + 1);
      expect(await readReminders(mia)).toEqual(["Lesson in 24 hours: Anna", "Lesson in 1 hour: Anna"]);
    });

    it("do not say 24 hours about a lesson moved closer than that", async () => {
      const id = await createLesson(inMinutes(3 * DAY));
      await database.db.update(lessonTable).set({ createdAt: inMinutes(-DAY) });
      await moveLesson(id, inMinutes(DAY - HOUR));

      await sweep(0);
      expect(await readCenter(mia)).toEqual([]);
    });

    it("are not sent about a cancelled lesson", async () => {
      const id = await createLesson(inMinutes(80));
      await app.lessonsAs(tutor).cancel({ id, scope: ChangeScope.Lesson });

      await sweep(21);

      expect(await readCenter(mia)).toEqual([]);
      expect(await readCenter(tutor)).toEqual([]);
    });

    it("are not emailed if the lesson was moved or cancelled before the email left", async () => {
      const moved = await createLesson(inMinutes(80));
      const cancelled = await createLesson(inMinutes(82));
      await sweep(23);
      expect(await readCenter(mia)).toHaveLength(2);

      await moveLesson(moved, inMinutes(5 * DAY));
      await app.lessonsAs(tutor).cancel({ id: cancelled, scope: ChangeScope.Lesson });

      expect(await readReminders(mia)).toEqual([]);
      expect(await readReminders(tutor)).toEqual([]);
    });
  });

  describe("about homework", () => {
    it("reach the student once, 24 hours before it is due", async () => {
      await giveHomework(inMinutes(2 * DAY));

      await sweep(DAY - 1);
      expect(await readReminders(mia)).toEqual([]);
      await sweep(DAY + 1);
      await sweep(DAY + 31);

      expect(await readReminders(mia)).toEqual(["Homework due soon: Essay"]);
      expect(await readReminders(tutor)).toEqual([]);
    });

    it("are not sent about a submitted work, a draft, or homework given less than 24 hours before", async () => {
      const submitted = await giveHomework(inMinutes(2 * DAY));
      await homeworkAs(mia).submit({ id: submitted, text: "Done", fileIds: [] });
      await giveHomework(inMinutes(2 * DAY), { isAssigned: false });
      await giveHomework(inMinutes(DAY - HOUR));

      await sweep(1);
      await sweep(DAY + 1);

      expect(await readCenter(mia)).toEqual([]);
    });

    it("are not emailed if the work was submitted before the email left", async () => {
      const id = await giveHomework(inMinutes(2 * DAY));
      await sweep(DAY + 1);
      await homeworkAs(mia).submit({ id, text: "Done", fileIds: [] });

      expect(await readReminders(mia)).toEqual([]);
    });

    it("skip a student without an account", async () => {
      await giveHomework(inMinutes(2 * DAY), { studentIds: [await addCard(null), miaCard] });

      await sweep(DAY + 1);

      expect(await readCenter(mia)).toHaveLength(1);
    });

    it("wake the sweep exactly 24 hours before, only for works that are not submitted", async () => {
      const dueAt = inMinutes(DAY + 20);
      const id = await giveHomework(dueAt);
      expect(await findNextDue()).toEqual(new Date(dueAt.getTime() - DAY * MINUTE_MS));

      await homeworkAs(mia).submit({ id, text: "Done", fileIds: [] });
      expect(await findNextDue()).toBeNull();
    });
  });

  describe("about unread messages", () => {
    it("collect all chats into one email after 30 minutes and do not repeat it", async () => {
      const zoe = await addUser(UserRole.Student, "Zoe");
      const miaChat = await openChat(mia, miaCard);
      const zoeChat = await openChat(zoe, await addCard(zoe));
      await send(mia, miaChat);
      await send(mia, miaChat);
      await send(zoe, zoeChat);

      await sweep(29);
      expect(await readReminders(tutor)).toEqual([]);
      await sweep(31);
      await sweep(61);

      expect(await readReminders(tutor)).toEqual(["3 unread messages"]);
      expect((await readMail(tutor))[0]?.text).toMatch(/Zoe: 1\nMia: 2/);
      expect(await readReminders(mia)).toEqual([]);
    });

    it("come again only for a message sent after the last one", async () => {
      const chatId = await openChat(mia, miaCard);
      await send(tutor, chatId);
      await sweep(31);
      expect(await readReminders(mia)).toEqual(["1 unread message"]);
      expect(await findNextDue()).toBeNull();

      await send(tutor, chatId);
      expect(await findNextDue()).not.toBeNull();
      await sweep(31);
      expect(await readReminders(mia)).toEqual(["1 unread message", "2 unread messages"]);
    });

    it("arrive once when two sweeps run at the same time", async () => {
      await send(tutor, await openChat(mia, miaCard));

      await Promise.all([sweep(31), sweep(31), sweep(32)]);

      expect(await readCenter(mia)).toHaveLength(1);
    });

    it("are not created for read messages, and not emailed if they were read before the email left", async () => {
      const chatId = await openChat(mia, miaCard);
      const first = await send(tutor, chatId);
      await chatAs(mia).markRead({ id: chatId, position: first.position });
      await sweep(31);
      expect(await readCenter(mia)).toEqual([]);

      const second = await send(tutor, chatId);
      await sweep(31);
      expect(await readCenter(mia)).toHaveLength(1);
      await chatAs(mia).markRead({ id: chatId, position: second.position });
      expect(await readReminders(mia)).toEqual([]);
    });

    it("do not tell a disconnected student about messages they can no longer open", async () => {
      await send(tutor, await openChat(mia, miaCard));
      await database.db.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, miaCard));

      await sweep(31);

      expect(await readCenter(mia)).toEqual([]);
    });

    it("do not repeat the other chats because of a message in a chat that is closed", async () => {
      const otherTutor = await addUser(UserRole.Tutor, "Paul");
      const chatId = await openChat(mia, miaCard);
      const otherChat = await openChat(mia, await addCard(mia, otherTutor), otherTutor);
      await send(otherTutor, otherChat);
      await sweep(31);
      expect(await readCenter(mia)).toHaveLength(1);

      await send(tutor, chatId);
      await database.db.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, miaCard));
      await sweep(31);

      expect(await readCenter(mia)).toHaveLength(1);
    });

    it("leave out messages that waited for days before the sweep saw them", async () => {
      await send(tutor, await openChat(mia, miaCard));
      await age(2 * DAY * MINUTE_MS);

      await sweep(0);

      expect(await readCenter(mia)).toEqual([]);
    });
  });

  it("stay in the center when their email is turned off", async () => {
    await centerOf(mia).setEmailSwitch({ type: NotificationType.LessonReminder, isEnabled: false });
    await createLesson(inMinutes(80));

    await sweep(21);

    expect(await readCenter(mia)).toEqual(["Lesson in 1 hour: Anna"]);
    expect(await readReminders(mia)).toEqual([]);
    expect(await readReminders(tutor)).toHaveLength(1);
  });

  it("reminds about a work withdrawn before its deadline comes close", async () => {
    const id = await giveHomework(inMinutes(2 * DAY));
    await homeworkAs(mia).submit({ id, text: "Done", fileIds: [] });
    await homeworkAs(mia).withdraw({ id });
    expect(await database.db.$count(homeworkWorkTable, eq(homeworkWorkTable.homeworkId, id))).toBe(1);

    await sweep(DAY + 1);

    expect(await readReminders(mia)).toEqual(["Homework due soon: Essay"]);
  });
});
