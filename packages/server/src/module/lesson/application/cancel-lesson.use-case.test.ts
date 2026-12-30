import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { LessonFormat, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { LessonSeriesErrorCode } from "@workspace/contract/lesson/lesson-series.error-code";
import { ChangeScope, RepeatEnd } from "@workspace/contract/lesson/lesson-series.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonSeriesTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestApp } from "#src/app/app.testing";

const toActor = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: userId,
  role,
});
const tutor = toActor("Anna", UserRole.Tutor);
const otherTutor = toActor("James", UserRole.Tutor);
const mia = toActor("Mia", UserRole.Student);
const leo = toActor("Leo", UserRole.Student);
const admin = toActor("Admin", UserRole.Admin);
const MIA_ID = randomUUID();
const LEO_ID = randomUUID();
const TOM_ID = randomUUID();
const GROUP_ID = randomUUID();
const DAY_MS = 86_400_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY_MS);
const toDate = (days: number) => inDays(days).toISOString().slice(0, 10);
const at = (days: number, time: string) => new Date(`${toDate(days)}T${time}:00Z`);

describe("cancelling and moving lessons", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;
  let notify: ReturnType<typeof spyOnNotify>;

  const spyOnNotify = () => vi.spyOn(app.modules.notification.api, "notify");

  beforeAll(async () => {
    database = await createTestDatabase();
    app = createTestApp(database.db);
    notify = spyOnNotify();
    const { db } = database;
    await db.insert(userTable).values(
      [tutor, otherTutor, mia, leo, admin].map(({ userId, email, name, role }) => ({
        id: userId,
        email,
        name,
        role,
      })),
    );
    await db.insert(studentTable).values([
      { id: MIA_ID, tutorId: tutor.userId, userId: mia.userId, name: "Mia Novak", currency: "EUR" },
      { id: LEO_ID, tutorId: tutor.userId, userId: leo.userId, name: "Leo Weber", currency: "EUR" },
      { id: TOM_ID, tutorId: tutor.userId, name: "Tom without an account", currency: "EUR" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: GROUP_ID, tutorId: tutor.userId, name: "English A2", lessonPrice: 15_00, currency: "EUR" });
    await db
      .insert(groupMemberTable)
      .values([MIA_ID, LEO_ID, TOM_ID].map((studentId) => ({ groupId: GROUP_ID, studentId })));
  });

  beforeEach(async () => {
    await database.db.delete(chargeTable);
    await database.db.delete(lessonTable);
    await database.db.delete(lessonSeriesTable);
    notify.mockClear();
  });

  afterAll(async () => {
    await database.drop();
  });

  async function createGroupLesson(startsAt = inDays(1)): Promise<string> {
    const { id } = await app.lessonsAs(tutor).create({
      studentId: null,
      groupId: GROUP_ID,
      startsAt,
      durationMinutes: 60,
      price: 15_00,
      format: LessonFormat.InPerson,
    });
    notify.mockClear();
    return id;
  }

  async function createDailySeries(end: { kind: "never" } | { kind: "count"; count: number }) {
    await app.lessonsAs(tutor).createSeries({
      audience: { studentId: MIA_ID },
      isoWeekdays: [1, 2, 3, 4, 5, 6, 7],
      intervalWeeks: 1,
      startDate: toDate(1),
      startTime: "18:00",
      timeZone: "UTC",
      end,
      durationMinutes: 60,
      format: LessonFormat.InPerson,
      meetUrl: null,
      price: 20_00,
      topic: null,
    });
    notify.mockClear();
    return readLessons();
  }

  const readLessons = () => database.db.select().from(lessonTable).orderBy(asc(lessonTable.seriesDate));
  const readStatuses = async () => (await readLessons()).map(({ status }) => status);
  const readCharges = () => database.db.select().from(chargeTable);
  const getNotices = () => notify.mock.calls.map(([, notice]) => notice);

  const pick = <T>(items: T[], index: number): T => {
    const item = items.at(index);
    if (!item) throw new Error(`No item ${index}`);
    return item;
  };

  describe("one lesson", () => {
    it("stays in the history with its reason and is not charged by default", async () => {
      const id = await createGroupLesson();

      await app.lessonsAs(tutor).cancel({ id, scope: ChangeScope.Lesson, reason: " I am ill " });

      const expected = { status: LessonStatus.Cancelled, cancelReason: "I am ill" };
      expect(await app.lessonsAs(tutor).get({ id })).toMatchObject(expected);
      expect(await app.lessonsAs(mia).get({ id })).toMatchObject(expected);
      const { items } = await app.lessonsAs(mia).list({ period: "upcoming" });
      expect(items).toMatchObject([{ id, status: LessonStatus.Cancelled }]);
      expect(await readCharges()).toEqual([]);
      const participants = await database.db.select().from(lessonParticipantTable);
      expect(participants.map(({ isCharged }) => isCharged)).toEqual([false, false, false]);
    });

    it("is charged to every participant when the tutor says so", async () => {
      const id = await createGroupLesson();

      await app.lessonsAs(tutor).cancel({ id, scope: ChangeScope.Lesson, isCharged: true });

      const charges = await readCharges();
      expect(charges.map(({ studentId }) => studentId).toSorted()).toEqual([MIA_ID, LEO_ID, TOM_ID].toSorted());
      expect(charges.map(({ amount }) => amount)).toEqual([15_00, 15_00, 15_00]);
    });

    it("tells every participant with an account, once", async () => {
      const id = await createGroupLesson();

      await app.lessonsAs(admin, tutor).cancel({ id, scope: ChangeScope.Lesson, reason: "Holiday" });

      expect(getNotices().map(({ userId }) => userId)).toHaveLength(2);
      expect(new Set(getNotices().map(({ userId }) => userId))).toEqual(new Set([mia.userId, leo.userId]));
      expect(getNotices()[0]).toMatchObject({
        type: "lessonChanged",
        data: {
          change: "cancelled",
          lesson: { id, tutorName: tutor.name, groupName: "English A2", studentName: null },
          isSeries: false,
          reason: "Holiday",
        },
      });
    });

    it("does not notify about a lesson that is already over", async () => {
      const id = await createGroupLesson();
      await database.db.update(lessonTable).set({ startsAt: inDays(-2), endsAt: inDays(-1) });

      await app.lessonsAs(tutor).cancel({ id, scope: ChangeScope.Lesson });

      expect(await readStatuses()).toEqual([LessonStatus.Cancelled]);
      expect(getNotices()).toEqual([]);
    });

    it("is refused to a student and another tutor, and for a lesson that is not scheduled or missing", async () => {
      const id = await createGroupLesson();
      const cancel = (actor: ActorType, lessonId = id) =>
        app.lessonsAs(actor).cancel({ id: lessonId, scope: ChangeScope.Lesson });
      const notFound = { code: "NOT_FOUND", data: { code: LessonErrorCode.NotFound } };

      await expect(cancel(mia)).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(cancel(otherTutor)).rejects.toMatchObject(notFound);
      await expect(cancel(tutor, randomUUID())).rejects.toMatchObject(notFound);
      expect(await readStatuses()).toEqual([LessonStatus.Scheduled]);

      for (const status of [LessonStatus.Completed, LessonStatus.Cancelled]) {
        await database.db.update(lessonTable).set({ status }).where(eq(lessonTable.id, id));
        await expect(cancel(tutor)).rejects.toMatchObject({ data: { code: LessonErrorCode.NotScheduled } });
      }
      expect(getNotices()).toEqual([]);
    });

    it("is cancelled once when two requests arrive together", async () => {
      const id = await createGroupLesson();

      const results = await Promise.allSettled(
        [1, 2].map(() => app.lessonsAs(tutor).cancel({ id, scope: ChangeScope.Lesson })),
      );

      expect(results.map(({ status }) => status).toSorted()).toEqual(["fulfilled", "rejected"]);
      expect(getNotices()).toHaveLength(2);
    });
  });

  describe("a series", () => {
    it.each([
      [ChangeScope.Lesson, ["scheduled", "scheduled", "cancelled", "scheduled"]],
      [ChangeScope.Following, ["scheduled", "scheduled", "cancelled", "cancelled"]],
      [ChangeScope.Series, ["cancelled", "cancelled", "cancelled", "cancelled"]],
    ])("cancels the lessons of the scope %s with one notification", async (scope, statuses) => {
      const lessons = await createDailySeries({ kind: RepeatEnd.Count, count: 4 });

      await app.lessonsAs(tutor).cancel({ id: pick(lessons, 2).id, scope });

      expect(await readStatuses()).toEqual(statuses);
      expect(getNotices()).toHaveLength(1);
      expect(getNotices()[0]?.data).toMatchObject({
        lesson: { id: pick(lessons, statuses.indexOf("cancelled")).id },
        isSeries: scope !== ChangeScope.Lesson,
      });
    });

    it("does not touch completed lessons", async () => {
      const lessons = await createDailySeries({ kind: RepeatEnd.Count, count: 3 });
      const completed = pick(lessons, 0).id;
      await database.db.update(lessonTable).set({ status: "completed" }).where(eq(lessonTable.id, completed));

      await app.lessonsAs(tutor).cancel({ id: completed, scope: ChangeScope.Series });

      expect(await readStatuses()).toEqual(["completed", "cancelled", "cancelled"]);
      await expect(app.lessonsAs(tutor).cancel({ id: completed, scope: ChangeScope.Series })).rejects.toMatchObject({
        data: { code: LessonSeriesErrorCode.NothingToChange },
      });
    });

    it("stops an endless series, so the sweep adds nothing to it", async () => {
      const before = await createDailySeries({ kind: RepeatEnd.Never });
      const kept = 3;

      await app.lessonsAs(tutor).cancel({ id: pick(before, kept).id, scope: ChangeScope.Following });
      for (const { run } of app.modules.lesson.sweep) {
        await run(inDays(40));
      }

      const statuses = await readStatuses();
      expect(statuses).toHaveLength(before.length);
      expect(statuses.filter((status) => status !== LessonStatus.Cancelled)).toHaveLength(kept);
    });

    it("cannot be charged as a whole", async () => {
      const lessons = await createDailySeries({ kind: RepeatEnd.Count, count: 2 });

      await expect(
        app.lessonsAs(tutor).cancel({ id: pick(lessons, 0).id, scope: ChangeScope.Series, isCharged: true }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
      expect(await readStatuses()).toEqual(["scheduled", "scheduled"]);
    });

    it("is closed for another tutor", async () => {
      const lessons = await createDailySeries({ kind: RepeatEnd.Count, count: 2 });

      for (const scope of [ChangeScope.Following, ChangeScope.Series]) {
        const id = pick(lessons, 0).id;
        await expect(app.lessonsAs(otherTutor).cancel({ id, scope })).rejects.toMatchObject({ code: "NOT_FOUND" });
        await expect(
          app.lessonsAs(otherTutor).move({ id, scope, startsAt: at(1, "10:00"), durationMinutes: 60 }),
        ).rejects.toMatchObject({ code: "NOT_FOUND" });
      }
      expect(await readLessons()).toEqual(lessons);
    });

    it.each([
      [ChangeScope.Lesson, ["18:00", "18:00", "19:30", "18:00"]],
      [ChangeScope.Following, ["18:00", "18:00", "19:30", "19:30"]],
      [ChangeScope.Series, ["19:30", "19:30", "19:30", "19:30"]],
    ])("moves the lessons of the scope %s with one notification", async (scope, times) => {
      const lessons = await createDailySeries({ kind: RepeatEnd.Count, count: 4 });

      await app.lessonsAs(tutor).move({
        id: pick(lessons, 2).id,
        scope,
        startsAt: at(3, "19:30"),
        durationMinutes: 45,
        reason: "New timetable",
      });

      const moved = await readLessons();
      expect(moved.map(({ startsAt }) => startsAt.toISOString())).toEqual(
        times.map((time, index) => at(index + 1, time).toISOString()),
      );
      const first = pick(lessons, times.indexOf("19:30"));
      expect(getNotices()).toHaveLength(1);
      expect(getNotices()[0]?.data).toMatchObject({
        change: "rescheduled",
        previous: { startsAt: first.startsAt, endsAt: first.endsAt },
        lesson: { id: first.id, startsAt: new Date(first.startsAt.getTime() + 90 * 60_000) },
        isSeries: scope !== ChangeScope.Lesson,
        reason: "New timetable",
      });
    });

    it("notifies about a new end time, but not about a new topic", async () => {
      const lessons = await createDailySeries({ kind: RepeatEnd.Count, count: 2 });
      const { id } = pick(lessons, 0);

      await app.lessonsAs(tutor).change({ id, scope: ChangeScope.Series, changes: { topic: "Speaking" } });
      expect(getNotices()).toEqual([]);

      await app
        .lessonsAs(tutor)
        .change({ id, scope: ChangeScope.Series, changes: { durationMinutes: 90 }, rescheduleReason: "Exam" });
      expect(getNotices()).toHaveLength(1);
      expect(getNotices()[0]?.data).toMatchObject({ change: "rescheduled", isSeries: true, reason: "Exam" });
    });
  });

  it("tells the participants the old and the new time of a moved lesson", async () => {
    const startsAt = inDays(1);
    const id = await createGroupLesson(startsAt);
    const later = inDays(2);

    await app.lessonsAs(tutor).move({ id, startsAt: later, durationMinutes: 60 });
    await app.lessonsAs(tutor).move({ id, startsAt: later, durationMinutes: 60 });

    expect(getNotices()).toHaveLength(2);
    expect(getNotices()[0]?.data).toMatchObject({
      change: "rescheduled",
      previous: { startsAt },
      lesson: { startsAt: later },
      isSeries: false,
      reason: null,
    });
    expect(new Set(getNotices().map(({ uniqueKey }) => uniqueKey)).size).toBe(2);
  });
});
