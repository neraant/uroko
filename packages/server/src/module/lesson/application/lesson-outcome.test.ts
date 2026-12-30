import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { type CreateLessonInputType, LessonFormat, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { RepeatEnd } from "@workspace/contract/lesson/lesson-series.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonSeriesTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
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
const admin = toActor("Admin", UserRole.Admin);

const MIA_ID = randomUUID();
const LEO_ID = randomUUID();
const GROUP_ID = randomUUID();
const HOUR_MS = 3_600_000;
const inHours = (hours: number) => new Date(Date.now() + hours * HOUR_MS);

describe("outcome of a lesson", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = createTestApp(database.db);
    await database.db
      .insert(userTable)
      .values(
        [tutor, otherTutor, mia, admin].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })),
      );
    await database.db.insert(studentTable).values([
      { id: MIA_ID, tutorId: tutor.userId, userId: mia.userId, name: "Mia Novak", currency: "EUR" },
      { id: LEO_ID, tutorId: tutor.userId, name: "Leo Brown", currency: "EUR" },
    ]);
    await database.db
      .insert(groupTable)
      .values({ id: GROUP_ID, tutorId: tutor.userId, name: "English A2", lessonPrice: 15_00, currency: "EUR" });
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(chargeTable);
    await db.delete(lessonTable);
    await db.delete(lessonSeriesTable);
    await db.delete(groupMemberTable);
    await db.insert(groupMemberTable).values([
      { groupId: GROUP_ID, studentId: MIA_ID },
      { groupId: GROUP_ID, studentId: LEO_ID, lessonPrice: 10_00 },
    ]);
  });

  afterAll(async () => {
    await database.drop();
  });

  const create = async (input: Partial<CreateLessonInputType> = {}) => {
    const { id } = await app.lessonsAs(tutor).create({
      studentId: null,
      groupId: GROUP_ID,
      startsAt: inHours(24),
      durationMinutes: 60,
      price: 15_00,
      format: LessonFormat.InPerson,
      ...input,
    });
    return id;
  };
  const createPast = () => create({ startsAt: inHours(-2) });

  const getStep = () => {
    const step = app.modules.lesson.sweep.find(({ name }) => name === "complete-lessons");
    if (!step?.nextDue) throw new Error("No completion step");
    return { run: step.run, nextDue: step.nextDue };
  };
  const readStatus = async (id: string) => (await app.lessonsAs(tutor).get({ id })).status;
  const readCharges = async (lessonId: string) => {
    const rows = await database.db.select().from(chargeTable).where(eq(chargeTable.lessonId, lessonId));
    return Object.fromEntries(rows.map(({ studentId, amount }) => [studentId === MIA_ID ? "Mia" : "Leo", amount]));
  };
  const EVERYONE = { Mia: 15_00, Leo: 10_00 };

  describe("completion", () => {
    it("completes a lesson when it ends, not earlier, and charges each participant their price", async () => {
      const id = await create();

      await getStep().run(inHours(24.9));
      expect(await readStatus(id)).toBe(LessonStatus.Scheduled);
      expect(await readCharges(id)).toEqual({});

      await getStep().run(inHours(25.1));
      expect(await readStatus(id)).toBe(LessonStatus.Completed);
      expect(await readCharges(id)).toEqual(EVERYONE);
    });

    it("changes nothing when it runs again or twice at the same time", async () => {
      const id = await create();
      await Promise.all([getStep().run(inHours(26)), getStep().run(inHours(26))]);
      const before = await database.db.select().from(chargeTable);
      await app.lessonsAs(tutor).markAttendance({ id, studentId: LEO_ID, isPresent: false, isCharged: false });

      await getStep().run(inHours(27));

      expect(before).toHaveLength(2);
      expect(await readStatus(id)).toBe(LessonStatus.Completed);
      expect(await readCharges(id)).toEqual({ Mia: 15_00 });
    });

    it("leaves a cancelled lesson alone", async () => {
      const id = await create();
      await database.db.update(lessonTable).set({ status: "cancelled" }).where(eq(lessonTable.id, id));

      await getStep().run(inHours(26));

      expect(await readStatus(id)).toBe(LessonStatus.Cancelled);
      expect(await readCharges(id)).toEqual({});
    });

    it("asks to be woken at the nearest end of a scheduled lesson", async () => {
      await create({ startsAt: inHours(5) });
      const nearest = await create({ startsAt: inHours(3) });
      await createPast();
      const { endsAt } = await app.lessonsAs(tutor).get({ id: nearest });

      expect(await getStep().nextDue(new Date(), inHours(10))).toEqual(endsAt);
      expect(await getStep().nextDue(new Date(), inHours(3.5))).toBeNull();
    });

    it("completes a lesson at once when it is created or moved into the past", async () => {
      const created = await createPast();
      const moved = await create();
      const running = await create({ startsAt: inHours(-0.5) });
      await app.lessonsAs(tutor).move({ id: moved, startsAt: inHours(-5), durationMinutes: 60 });

      for (const id of [created, moved]) {
        expect(await readStatus(id)).toBe(LessonStatus.Completed);
        expect(await readCharges(id)).toEqual(EVERYONE);
      }
      expect(await readStatus(running)).toBe(LessonStatus.Scheduled);
    });

    it("completes only the lesson of a series that has already ended", async () => {
      const isMorning = new Date().getUTCHours() < 12;
      const localStart = new Date(Date.now() - 10 * 60_000 + (isMorning ? 12 * HOUR_MS : 0));
      const [startDate = "", startTime = ""] = localStart.toISOString().split("T");
      await app.lessonsAs(tutor).createSeries({
        audience: { studentId: MIA_ID },
        isoWeekdays: [1, 2, 3, 4, 5, 6, 7],
        intervalWeeks: 1,
        startDate,
        startTime: startTime.slice(0, 5),
        timeZone: isMorning ? "Etc/GMT-12" : "UTC",
        end: { kind: RepeatEnd.Count, count: 3 },
        durationMinutes: 5,
        format: LessonFormat.InPerson,
        meetUrl: null,
        price: 20_00,
        topic: null,
      });

      const lessons = await database.db.select().from(lessonTable).orderBy(lessonTable.startsAt);
      expect(lessons.map(({ status }) => status)).toEqual(["completed", "scheduled", "scheduled"]);
      expect(await database.db.$count(chargeTable)).toBe(1);
    });
  });

  describe("correcting the status", () => {
    it("removes the charges when the lesson did not take place, and brings them back", async () => {
      const id = await createPast();

      await app.lessonsAs(tutor).correctStatus({ id, status: LessonStatus.Cancelled });
      expect(await readStatus(id)).toBe(LessonStatus.Cancelled);
      expect(await readCharges(id)).toEqual({});

      await getStep().run(new Date());
      expect(await readStatus(id)).toBe(LessonStatus.Cancelled);

      await app.lessonsAs(admin, tutor).correctStatus({ id, status: LessonStatus.Completed });
      expect(await readStatus(id)).toBe(LessonStatus.Completed);
      expect(await readCharges(id)).toEqual(EVERYONE);
    });

    it("keeps the decisions about charges when the status is already right", async () => {
      const id = await createPast();
      await app.lessonsAs(tutor).markAttendance({ id, studentId: LEO_ID, isPresent: false, isCharged: false });

      await app.lessonsAs(tutor).correctStatus({ id, status: LessonStatus.Completed });

      expect(await readCharges(id)).toEqual({ Mia: 15_00 });
    });

    it("refuses a lesson that has not ended", async () => {
      const id = await create({ startsAt: inHours(-0.5) });

      for (const status of [LessonStatus.Completed, LessonStatus.Cancelled]) {
        await expect(app.lessonsAs(tutor).correctStatus({ id, status })).rejects.toMatchObject({
          data: { code: LessonErrorCode.NotEnded },
        });
      }
    });
  });

  describe("attendance", () => {
    it("counts everyone as present until the tutor says otherwise", async () => {
      const { participants } = await app.lessonsAs(tutor).get({ id: await createPast() });

      expect(participants.map(({ isPresent, isCharged }) => ({ isPresent, isCharged }))).toEqual([
        { isPresent: true, isCharged: true },
        { isPresent: true, isCharged: true },
      ]);
    });

    it("lets the tutor keep or remove the charge of a student who missed the lesson", async () => {
      const id = await createPast();
      const mark = (isPresent: boolean, isCharged: boolean) =>
        app.lessonsAs(tutor).markAttendance({ id, studentId: LEO_ID, isPresent, isCharged });

      await mark(false, true);
      expect(await readCharges(id)).toEqual(EVERYONE);
      await mark(false, false);
      expect(await readCharges(id)).toEqual({ Mia: 15_00 });
      expect((await app.lessonsAs(tutor).get({ id })).participants).toContainEqual(
        expect.objectContaining({ studentId: LEO_ID, isPresent: false, isCharged: false }),
      );
      await expect(mark(true, false)).rejects.toMatchObject({ code: "BAD_REQUEST" });
      await mark(true, true);
      expect(await readCharges(id)).toEqual(EVERYONE);
    });

    it("is marked only in a completed lesson and only for its participants", async () => {
      const upcoming = await create();
      const past = await create({ startsAt: inHours(-2), groupId: null, studentId: MIA_ID });
      const absent = { studentId: LEO_ID, isPresent: false, isCharged: true };

      await expect(app.lessonsAs(tutor).markAttendance({ id: upcoming, ...absent })).rejects.toMatchObject({
        data: { code: LessonErrorCode.NotCompleted },
      });
      await expect(app.lessonsAs(tutor).markAttendance({ id: past, ...absent })).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });
  });

  describe("summary", () => {
    it("is written after the lesson, seen by the participant and can be cleared", async () => {
      const id = await createPast();

      await app.lessonsAs(tutor).saveSummary({ id, summary: "  Past Simple, page 12 " });
      expect((await app.lessonsAs(mia).get({ id })).summary).toBe("Past Simple, page 12");

      await app.lessonsAs(tutor).saveSummary({ id, summary: " " });
      expect((await app.lessonsAs(tutor).get({ id })).summary).toBeNull();
      await expect(app.lessonsAs(tutor).saveSummary({ id: await create(), summary: "Early" })).rejects.toMatchObject({
        data: { code: LessonErrorCode.NotCompleted },
      });
    });

    it("is closed for a student who left the group", async () => {
      const id = await createPast();
      await app.lessonsAs(tutor).saveSummary({ id, summary: "Past Simple" });
      await database.db.delete(groupMemberTable).where(eq(groupMemberTable.studentId, MIA_ID));

      expect(await app.lessonsAs(mia).get({ id })).toMatchObject({ access: "history", summary: null });
    });
  });

  it("refuses a student and answers another tutor as if there were no lesson", async () => {
    const id = await createPast();
    const actions = [
      (actor: ActorType) => app.lessonsAs(actor).correctStatus({ id, status: LessonStatus.Cancelled }),
      (actor: ActorType) =>
        app.lessonsAs(actor).markAttendance({ id, studentId: MIA_ID, isPresent: false, isCharged: false }),
      (actor: ActorType) => app.lessonsAs(actor).saveSummary({ id, summary: "Mine" }),
    ];

    for (const act of actions) {
      await expect(act(mia)).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(act(otherTutor)).rejects.toMatchObject({
        code: "NOT_FOUND",
        data: { code: LessonErrorCode.NotFound },
      });
    }
    expect(await app.lessonsAs(tutor).get({ id })).toMatchObject({ status: "completed", summary: null });
    expect(await readCharges(id)).toEqual(EVERYONE);
  });
});
