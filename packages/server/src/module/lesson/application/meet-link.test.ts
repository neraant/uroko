import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { type CreateLessonInputType, LessonFormat, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { ChangeScope, type CreateSeriesInputType, RepeatEnd } from "@workspace/contract/lesson/lesson-series.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { lessonSeriesTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { outboxTable } from "@workspace/database/schema/outbox.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { asc, eq } from "drizzle-orm";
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
const HOUR_MS = 3_600_000;
const LINK = "https://meet.google.com/abc-defg-hij";
const NEW_LINK = "https://meet.google.com/xyz-uvwx-rst";

const inHours = (hours: number) => new Date(Date.now() + hours * HOUR_MS);

describe("the Google Meet link of a lesson", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = createTestApp(database.db);
    await database.db.insert(userTable).values(
      [tutor, otherTutor, mia, admin].map(({ userId, email, name, role }) => ({
        id: userId,
        email,
        name,
        role,
      })),
    );
    await database.db
      .insert(studentTable)
      .values({ id: MIA_ID, tutorId: tutor.userId, userId: mia.userId, name: "Mia Novak", currency: "EUR" });
  });

  beforeEach(async () => {
    await database.db.delete(chargeTable);
    await database.db.delete(lessonTable);
    await database.db.delete(lessonSeriesTable);
    await database.db.delete(outboxTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  const create = async (input: Partial<CreateLessonInputType> = {}) => {
    const { id } = await app.lessonsAs(tutor).create({
      studentId: MIA_ID,
      groupId: null,
      startsAt: inHours(24),
      durationMinutes: 60,
      price: 20_00,
      format: LessonFormat.Meet,
      meetUrl: LINK,
      ...input,
    });
    return id;
  };

  const createSeries = (changes: Partial<CreateSeriesInputType> = {}) =>
    app.lessonsAs(tutor).createSeries({
      audience: { studentId: MIA_ID },
      isoWeekdays: [1, 2, 3, 4, 5, 6, 7],
      intervalWeeks: 1,
      startDate: inHours(24).toISOString().slice(0, 10),
      startTime: "18:00",
      timeZone: "UTC",
      end: { kind: RepeatEnd.Count, count: 3 },
      durationMinutes: 60,
      format: LessonFormat.Meet,
      meetUrl: LINK,
      price: 20_00,
      topic: null,
      ...changes,
    });

  const listPlaces = async () => {
    const { format, meetUrl, startsAt } = lessonTable;
    const rows = await database.db.select({ format, meetUrl }).from(lessonTable).orderBy(asc(startsAt));
    return rows.map((row) => `${row.format} ${row.meetUrl}`);
  };

  const countCallChecks = () => database.db.$count(outboxTable, eq(outboxTable.kind, "call.followPlace"));

  it("is saved with a new lesson and with every lesson of a series", async () => {
    await create({ startsAt: inHours(1) });
    await createSeries();

    expect(await listPlaces()).toEqual(Array(4).fill(`meet ${LINK}`));
  });

  it.each([LessonFormat.Uroko, LessonFormat.InPerson])("is dropped for the format %s", async (format) => {
    await create({ format, startsAt: inHours(1) });
    await createSeries({ format });

    expect(await listPlaces()).toEqual(Array(4).fill(`${format} null`));
  });

  it("is shown in the lesson and the calendar to the tutor only", async () => {
    const id = await create();
    const range = { from: inHours(0), to: inHours(48) };
    const read = async (actor: ActorType, workspace = actor) => {
      const lessons = app.lessonsAs(actor, workspace);
      const { meetUrl } = await lessons.get({ id });
      const { lessons: planned } = await lessons.calendar(range);
      return [meetUrl, planned[0]?.meetUrl];
    };

    expect(await read(tutor)).toEqual([LINK, LINK]);
    expect(await read(admin, tutor)).toEqual([LINK, LINK]);
    expect(await read(mia)).toEqual([null, null]);
  });

  it.each([
    "http://meet.google.com/abc-defg-hij",
    "https://meet.google.com.evil.example/abc-defg-hij",
    "https://meet.google.com@evil.example/abc",
    "https://evil.example/https://meet.google.com/abc",
    "https://meet.google.com/",
    "https://meet.google.com//evil.example",
    "https://meet.google.com/abc defg",
    "javascript:alert(1)",
    "",
  ])("cannot be %j", async (meetUrl) => {
    const id = await create({ meetUrl: null });
    const refused = { code: "BAD_REQUEST" };

    await expect(create({ meetUrl })).rejects.toMatchObject(refused);
    await expect(createSeries({ meetUrl })).rejects.toMatchObject(refused);
    await expect(app.lessonsAs(tutor).setMeetLink({ id, meetUrl })).rejects.toMatchObject(refused);
    await expect(
      app.lessonsAs(tutor).change({ id, scope: ChangeScope.Lesson, changes: { meetUrl } }),
    ).rejects.toMatchObject(refused);
    expect(await listPlaces()).toEqual(["meet null"]);
  });

  it("disappears when the lesson moves to another format, and one lesson of a series keeps its own", async () => {
    await createSeries();
    const lessons = await database.db.select().from(lessonTable).orderBy(asc(lessonTable.startsAt));
    const [first, second] = lessons.map(({ id }) => id) as [string, string];
    await app.lessonsAs(tutor).setMeetLink({ id: second, meetUrl: NEW_LINK });

    await app.lessonsAs(tutor).change({
      id: first,
      scope: ChangeScope.Series,
      changes: { format: LessonFormat.InPerson, meetUrl: LINK },
    });

    expect(await listPlaces()).toEqual(["in_person null", `meet ${NEW_LINK}`, "in_person null"]);
    await app
      .lessonsAs(tutor)
      .change({ id: second, scope: ChangeScope.Lesson, changes: { format: LessonFormat.Uroko } });
    expect(await listPlaces()).toEqual(["in_person null", "uroko null", "in_person null"]);
  });

  it("switches a call in Uroko that has already started, and the call hears about it", async () => {
    const id = await create({ format: LessonFormat.Uroko, startsAt: inHours(-0.5) });
    expect(await countCallChecks()).toBe(0);

    await app.lessonsAs(tutor).setMeetLink({ id, meetUrl: ` ${LINK} ` });

    expect(await listPlaces()).toEqual([`meet ${LINK}`]);
    expect(await countCallChecks()).toBe(1);
  });

  it("tells the call about a change of the place, not about other changes", async () => {
    const id = await create();
    const change = (changes: Parameters<ReturnType<typeof app.lessonsAs>["change"]>[0]["changes"]) =>
      app.lessonsAs(tutor).change({ id, scope: ChangeScope.Lesson, changes });

    await change({ topic: "Past simple", format: LessonFormat.Meet, meetUrl: LINK });
    expect(await countCallChecks()).toBe(0);

    await change({ meetUrl: NEW_LINK });
    expect(await countCallChecks()).toBe(1);
  });

  it("is set only by the tutor of the lesson or an admin in their workspace", async () => {
    const id = await create();
    const setAs = (actor: ActorType, workspace = actor) =>
      app.lessonsAs(actor, workspace).setMeetLink({ id, meetUrl: NEW_LINK });

    await expect(setAs(otherTutor)).rejects.toMatchObject({ data: { code: LessonErrorCode.NotFound } });
    await expect(setAs(mia)).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await listPlaces()).toEqual([`meet ${LINK}`]);

    await setAs(admin, tutor);
    expect(await listPlaces()).toEqual([`meet ${NEW_LINK}`]);
  });

  it.each([LessonStatus.Completed, LessonStatus.Cancelled])("does not change in a %s lesson", async (status) => {
    const id = await create();
    await database.db.update(lessonTable).set({ status });

    await expect(app.lessonsAs(tutor).setMeetLink({ id, meetUrl: NEW_LINK })).rejects.toMatchObject({
      data: { code: LessonErrorCode.NotScheduled },
    });
  });
});
