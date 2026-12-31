import { randomUUID } from "node:crypto";
import { createRouterClient, ORPCError } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { InvitationState, NotInvitedReason } from "@workspace/contract/invitation/invitation.schema";
import { ProfileErrorCode } from "@workspace/contract/profile/profile.error-code";
import { userTable, verificationTable } from "@workspace/database/schema/auth.schema";
import {
  chargeTable,
  lessonPackageTable,
  paymentRevisionTable,
  paymentTable,
} from "@workspace/database/schema/billing.schema";
import {
  boardPermissionTable,
  boardTable,
  boardUpdateTable,
  lessonBoardTable,
} from "@workspace/database/schema/board.schema";
import { callSessionTable } from "@workspace/database/schema/call.schema";
import { chatMemberTable, chatTable, messageTable } from "@workspace/database/schema/chat.schema";
import { fileLinkTable } from "@workspace/database/schema/file-link.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import {
  homeworkReviewTable,
  homeworkTable,
  homeworkVersionTable,
  homeworkWorkTable,
} from "@workspace/database/schema/homework.schema";
import {
  busySlotTable,
  lessonParticipantTable,
  lessonSeriesTable,
  lessonTable,
} from "@workspace/database/schema/lesson.schema";
import { notificationTable } from "@workspace/database/schema/notification.schema";
import { outboxTable } from "@workspace/database/schema/outbox.schema";
import { profileTable, tutorSettingsTable } from "@workspace/database/schema/profile.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { and, eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { createLogger } from "#src/shared/log/app.logger";
import type { EmailMessageType } from "#src/shared/service/email/email.port";

const createActor = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: userId,
  role,
});
const tutor = createActor("tutor", UserRole.Tutor);
const otherTutor = createActor("other-tutor", UserRole.Tutor);
const mia = createActor("mia", UserRole.Student);
const leo = createActor("leo", UserRole.Student);
const admin = createActor("admin", UserRole.Admin);
const secondAdmin = createActor("second-admin", UserRole.Admin);

const currency = "EUR";
const HOUR_MS = 60 * 60 * 1000;

describe("account deletion", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;
  let emails: EmailMessageType[] = [];

  beforeAll(async () => {
    database = await createTestDatabase();
    app = createTestApp(database.db, {
      email: {
        mailbox: null,
        send: (message) => {
          emails.push(message);
          return Promise.resolve();
        },
      },
    });
  });

  beforeEach(async () => {
    const { db } = database;
    emails = [];
    await db.execute(sql`TRUNCATE ${userTable}, ${verificationTable}, ${outboxTable} CASCADE`);
    await db
      .insert(userTable)
      .values([tutor, otherTutor, mia, leo, admin].map(({ userId, ...user }) => ({ id: userId, ...user })));
  });

  afterAll(async () => {
    await database.drop();
  });

  const contextOf = (actor: ActorType, workspace = actor) => ({
    context: {
      headers: new Headers(),
      logger: createLogger("silent"),
      openScope: () => Promise.resolve({ actor, workspace }),
    },
  });
  const profileAs = (actor: ActorType, workspace = actor) =>
    createRouterClient(app.modules.profile.router, contextOf(actor, workspace));

  async function requestToken(actor: ActorType): Promise<string> {
    await profileAs(actor).requestDeletion();
    await app.jobs.outbox();
    const url = /https?:\/\/\S+/.exec(emails.at(-1)?.text ?? "")?.[0] ?? "";
    return new URL(url).searchParams.get("token") ?? "";
  }

  async function deleteAccount(actor: ActorType): Promise<void> {
    await profileAs(actor).confirmDeletion({ token: await requestToken(actor) });
  }

  async function readErrorCode(call: Promise<unknown>): Promise<unknown> {
    const error = await call.then(
      () => null,
      (err: unknown) => err,
    );
    return error instanceof ORPCError ? (error.data as { code?: string } | undefined)?.code : error;
  }

  const listJobs = async (kind: string) =>
    (await database.db.select().from(outboxTable).where(eq(outboxTable.kind, kind))).map(({ data, runAt }) => ({
      data,
      runAt,
    }));

  const userExists = async ({ userId }: ActorType) =>
    (await database.db.$count(userTable, eq(userTable.id, userId))) === 1;

  async function addFile(owner: ActorType, values: Partial<typeof fileTable.$inferInsert> = {}) {
    const id = randomUUID();
    const storageKey = `files/${id}`;
    await database.db.insert(fileTable).values({
      id,
      ownerId: owner.userId,
      uploadedBy: owner.userId,
      storageKey,
      name: "photo.jpg",
      contentType: "image/jpeg",
      size: 10,
      status: "ready",
      ...values,
    });
    return { id, storageKey };
  }

  async function fillWorkspace(owner: ActorType) {
    const { db } = database;
    const tutorId = owner.userId;
    const miaCard = randomUUID();
    const leoCard = randomUUID();
    await db.insert(studentTable).values([
      { id: miaCard, tutorId, userId: mia.userId, name: "Mia Novak", currency },
      { id: leoCard, tutorId, userId: leo.userId, name: "Leo Brown", currency },
    ]);
    const groupId = randomUUID();
    await db.insert(groupTable).values({ id: groupId, tutorId, name: "Group", lessonPrice: 1000, currency });
    await db.insert(groupMemberTable).values([miaCard, leoCard].map((studentId) => ({ groupId, studentId })));

    const seriesId = randomUUID();
    await db.insert(lessonSeriesTable).values({
      id: seriesId,
      tutorId,
      studentId: miaCard,
      intervalWeeks: 1,
      isoWeekdays: [1],
      timeZone: "UTC",
      startDate: "2026-01-05",
      startTime: "10:00",
      durationMinutes: 60,
      generatedUntil: "2026-02-01",
      format: "uroko",
      price: 1000,
      currency,
    });
    const time = { startsAt: new Date("2026-01-05T10:00:00Z"), endsAt: new Date("2026-01-05T11:00:00Z") };
    const lessonId = randomUUID();
    const groupLessonId = randomUUID();
    const lesson = { tutorId, ...time, format: "uroko", status: "completed" } as const;
    await db.insert(lessonTable).values([
      { ...lesson, id: lessonId, studentId: miaCard, seriesId, seriesDate: "2026-01-05" },
      { ...lesson, id: groupLessonId, groupId },
    ]);
    const participants = [
      { lessonId, studentId: miaCard },
      { lessonId: groupLessonId, studentId: miaCard },
      { lessonId: groupLessonId, studentId: leoCard },
    ];
    await db.insert(lessonParticipantTable).values(participants.map((row) => ({ ...row, price: 1000, currency })));
    await db.insert(busySlotTable).values({ id: randomUUID(), tutorId, ...time });

    const packageId = randomUUID();
    await db
      .insert(lessonPackageTable)
      .values({ id: packageId, studentId: miaCard, lessonCount: 5, price: 1, currency });
    const charge = { currency, chargedAt: time.endsAt };
    await db
      .insert(chargeTable)
      .values([
        ...participants.map((row) => ({ ...charge, ...row, id: randomUUID(), kind: "lesson" as const, amount: 1000 })),
        { ...charge, id: randomUUID(), studentId: miaCard, kind: "package", packageId, amount: 1 },
      ]);
    const paymentId = randomUUID();
    const payment = { studentId: miaCard, amount: 500, currency, paidOn: "2026-01-06", method: "cash" } as const;
    await db.insert(paymentTable).values([
      { ...payment, id: paymentId },
      { ...payment, id: randomUUID(), deletedAt: new Date() },
    ]);
    await db.insert(paymentRevisionTable).values({
      id: randomUUID(),
      paymentId,
      changedBy: tutorId,
      previousAmount: 1,
      previousPaidOn: "2026-01-06",
      previousMethod: "cash",
    });

    const boardId = randomUUID();
    await db.insert(boardTable).values({ id: boardId, tutorId, name: "Board" });
    await db.insert(boardUpdateTable).values({ boardId, data: Buffer.from([1]) });
    await db.insert(boardPermissionTable).values({ boardId, studentId: miaCard, canDraw: true });
    await db.insert(lessonBoardTable).values({ boardId, lessonId });

    const homeworkId = randomUUID();
    const workId = randomUUID();
    const versionId = randomUUID();
    await db.insert(homeworkTable).values([
      { id: homeworkId, tutorId, title: "Essay", lessonId, groupId, boardId, assignedAt: time.endsAt },
      { id: randomUUID(), tutorId, title: "Draft" },
    ]);
    await db.insert(homeworkWorkTable).values([
      { id: workId, homeworkId, studentId: miaCard, status: "submitted", submittedAt: time.endsAt },
      { id: randomUUID(), homeworkId, studentId: leoCard },
    ]);
    await db
      .insert(homeworkVersionTable)
      .values({ id: versionId, workId, number: 1, submittedBy: mia.userId, submittedAt: time.endsAt });
    await db.insert(homeworkReviewTable).values({ id: randomUUID(), versionId, reviewedBy: tutorId });

    const chatId = randomUUID();
    const messageId = randomUUID();
    await db.insert(chatTable).values({ id: chatId, tutorId, groupId });
    await db.insert(chatMemberTable).values([owner, mia, leo].map(({ userId }) => ({ chatId, userId })));
    await db.insert(messageTable).values([
      { id: messageId, chatId, authorId: mia.userId, text: "Hello" },
      { id: randomUUID(), chatId, authorId: tutorId, text: "Hi", replyToId: messageId },
    ]);

    const file = await addFile(owner, { uploadedBy: mia.userId });
    await db.insert(fileLinkTable).values([
      { id: randomUUID(), fileId: file.id, messageId },
      { id: randomUUID(), fileId: file.id, versionId },
    ]);
    await db.insert(notificationTable).values([
      { id: randomUUID(), userId: tutorId, type: "x", data: {}, uniqueKey: randomUUID() },
      { id: randomUUID(), userId: mia.userId, studentId: miaCard, type: "x", data: {}, uniqueKey: randomUUID() },
    ]);
    await db.insert(tutorSettingsTable).values({ userId: tutorId, currency });
    return { miaCard, leoCard, groupId, lessonId, groupLessonId, boardId, chatId, messageId, file };
  }

  const ownedTables = {
    studentTable,
    groupTable,
    lessonSeriesTable,
    lessonTable,
    lessonParticipantTable,
    busySlotTable,
    chargeTable,
    lessonPackageTable,
    paymentTable,
    paymentRevisionTable,
    boardTable,
    boardUpdateTable,
    boardPermissionTable,
    lessonBoardTable,
    homeworkTable,
    homeworkWorkTable,
    homeworkVersionTable,
    homeworkReviewTable,
    chatTable,
    chatMemberTable,
    messageTable,
    fileTable,
    fileLinkTable,
    notificationTable,
    tutorSettingsTable,
  };

  async function countRows(): Promise<Record<string, number>> {
    const counts = Object.entries(ownedTables).map(
      async ([name, table]) => [name, await database.db.$count(table)] as const,
    );
    return Object.fromEntries(await Promise.all(counts));
  }

  it("deletes everything a tutor owns and nothing of another tutor", async () => {
    await fillWorkspace(otherTutor);
    const rowsOfOtherTutor = await countRows();
    await fillWorkspace(tutor);

    await deleteAccount(tutor);

    expect(await countRows()).toEqual(rowsOfOtherTutor);
    expect(await userExists(tutor)).toBe(false);
    expect(await userExists(mia)).toBe(true);
  });

  it("shows a tutor what will be lost", async () => {
    await fillWorkspace(tutor);
    await fillWorkspace(otherTutor);
    await addFile(tutor);

    expect(await profileAs(tutor).getDeletion()).toEqual({
      losses: [
        { kind: "students", count: 2 },
        { kind: "groups", count: 1 },
        { kind: "lessons", count: 2 },
        { kind: "homework", count: 2 },
        { kind: "boards", count: 1 },
        { kind: "messages", count: 2 },
        { kind: "files", count: 1 },
        { kind: "payments", count: 1 },
      ],
      role: UserRole.Tutor,
      isLastAdmin: false,
    });
  });

  it("shows a student only what they can still open", async () => {
    await fillWorkspace(tutor);
    const { miaCard } = await fillWorkspace(otherTutor);
    await database.db.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, miaCard));

    expect((await profileAs(mia).getDeletion()).losses).toEqual([
      { kind: "tutors", count: 1 },
      { kind: "lessons", count: 2 },
      { kind: "homework", count: 1 },
    ]);
  });

  it("counts a whiteboard once for a student, only while a lesson opens it to them", async () => {
    const { db } = database;
    const { miaCard, groupId, lessonId, groupLessonId, boardId } = await fillWorkspace(tutor);
    const countBoards = async () =>
      (await profileAs(mia).getDeletion()).losses.find(({ kind }) => kind === "boards")?.count ?? 0;

    expect(await countBoards()).toBe(0);

    await db.update(lessonBoardTable).set({ isOpenToStudents: true });
    await db.insert(lessonBoardTable).values({ boardId, lessonId: groupLessonId, isOpenToStudents: true });
    expect(await countBoards()).toBe(1);

    await db.delete(lessonBoardTable).where(eq(lessonBoardTable.lessonId, lessonId));
    expect(await countBoards()).toBe(1);

    await db
      .delete(groupMemberTable)
      .where(and(eq(groupMemberTable.groupId, groupId), eq(groupMemberTable.studentId, miaCard)));
    expect(await countBoards()).toBe(0);
  });

  it("leaves the card, payments and messages of a deleted student to the tutor", async () => {
    const { miaCard, chatId, messageId } = await fillWorkspace(tutor);
    const before = await countRows();

    await deleteAccount(mia);

    expect(await countRows()).toEqual({
      ...before,
      chatMemberTable: Number(before.chatMemberTable) - 1,
      notificationTable: Number(before.notificationTable) - 1,
    });
    const access = await createRouterClient(app.modules.invitation.router, contextOf(tutor)).get({ id: miaCard });
    expect(access).toMatchObject({ state: InvitationState.NotInvited, reason: NotInvitedReason.Disconnected });
    const { items } = await createRouterClient(app.modules.chat.router, contextOf(leo)).messages({ id: chatId });
    expect(items.find(({ id }) => id === messageId)).toMatchObject({ text: "Hello", author: null });
  });

  it("deletes the stored files of the account and keeps those a student gave to the tutor", async () => {
    const { file } = await fillWorkspace(tutor);
    const unsent = await addFile(mia, { status: "uploading" });

    await deleteAccount(mia);

    const [now, afterUploadLinkExpires, ...others] = (await listJobs("file.deleteObjects")).toSorted(
      (a, b) => a.runAt.getTime() - b.runAt.getTime(),
    );
    expect(others).toEqual([]);
    expect(now?.data).toEqual({ storageKeys: [unsent.storageKey] });
    expect(afterUploadLinkExpires?.data).toEqual({ storageKeys: [unsent.storageKey] });
    expect(afterUploadLinkExpires?.runAt.getTime()).toBeGreaterThan(Date.now() + 14 * 60_000);

    await database.db.delete(outboxTable);
    await deleteAccount(tutor);
    expect((await listJobs("file.deleteObjects")).map(({ data }) => data)).toEqual([
      { storageKeys: [file.storageKey] },
    ]);
  });

  it("removes a deleted student from the call and closes the call of a deleted tutor", async () => {
    const { lessonId } = await fillWorkspace(tutor);
    const sessionId = randomUUID();
    await database.db.insert(callSessionTable).values({ id: sessionId, lessonId });

    await deleteAccount(mia);
    expect((await listJobs("call.removeParticipant")).map(({ data }) => data)).toEqual([
      { sessionId, userId: mia.userId },
    ]);

    await deleteAccount(tutor);
    expect((await listJobs("call.closeRoom")).map(({ data }) => data)).toEqual([{ sessionId }]);
  });

  it("sends the link to the account's address in its language", async () => {
    await database.db.insert(profileTable).values({ userId: tutor.userId, locale: "ru" });

    await requestToken(tutor);

    expect(emails).toHaveLength(1);
    expect(emails[0]).toMatchObject({ to: { email: tutor.email }, subject: "Подтвердите удаление аккаунта" });
  });

  it("keeps the token out of the database", async () => {
    const token = await requestToken(tutor);

    const rows = [
      ...(await database.db.select().from(verificationTable)),
      ...(await listJobs("profile.deletionEmail")),
    ];
    expect(rows).toHaveLength(2);
    expect(JSON.stringify(rows)).not.toContain(token);
  });

  it("sends at most 5 links in an hour", async () => {
    for (let count = 0; count < 5; count++) {
      await profileAs(tutor).requestDeletion();
    }

    expect(await readErrorCode(profileAs(tutor).requestDeletion())).toBe(ProfileErrorCode.DeletionTooManyEmails);
    await profileAs(otherTutor).requestDeletion();
  });

  it("does not accept someone else's, an unknown or an expired link", async () => {
    const token = await requestToken(tutor);
    const confirm = (actor: ActorType, value: string) =>
      readErrorCode(profileAs(actor).confirmDeletion({ token: value }));

    expect(await confirm(otherTutor, token)).toBe(ProfileErrorCode.DeletionLinkInvalid);
    expect(await confirm(tutor, "unknown")).toBe(ProfileErrorCode.DeletionLinkInvalid);
    await database.db.update(verificationTable).set({ expiresAt: new Date(Date.now() - HOUR_MS) });
    expect(await confirm(tutor, token)).toBe(ProfileErrorCode.DeletionLinkInvalid);
    expect(await userExists(tutor)).toBe(true);
    expect(await userExists(otherTutor)).toBe(true);
  });

  it("removes the links together with the account", async () => {
    await requestToken(tutor);

    await deleteAccount(tutor);

    expect(await database.db.$count(verificationTable)).toBe(0);
  });

  it("does not let an admin delete the account whose workspace is open", async () => {
    const token = await requestToken(tutor);
    const asAdmin = profileAs(admin, tutor);

    expect(await readErrorCode(asAdmin.requestDeletion())).toBe(ProfileErrorCode.DeletionNotOwnAccount);
    expect(await readErrorCode(asAdmin.confirmDeletion({ token }))).toBe(ProfileErrorCode.DeletionNotOwnAccount);
    expect(await userExists(tutor)).toBe(true);
  });

  it("does not delete the last admin", async () => {
    expect(await profileAs(admin).getDeletion()).toEqual({ losses: [], role: UserRole.Admin, isLastAdmin: true });
    expect(await readErrorCode(profileAs(admin).requestDeletion())).toBe(ProfileErrorCode.LastAdmin);
  });

  it("keeps one admin when the last two confirm at the same time", async () => {
    const { userId, ...user } = secondAdmin;
    await database.db.insert(userTable).values({ id: userId, ...user });
    const token = await requestToken(admin);
    const secondToken = await requestToken(secondAdmin);

    const codes = await Promise.all([
      readErrorCode(profileAs(admin).confirmDeletion({ token })),
      readErrorCode(profileAs(secondAdmin).confirmDeletion({ token: secondToken })),
    ]);

    expect(codes.toSorted()).toEqual([ProfileErrorCode.LastAdmin, null]);
    expect(await database.db.$count(userTable, eq(userTable.role, UserRole.Admin))).toBe(1);
  });
});
