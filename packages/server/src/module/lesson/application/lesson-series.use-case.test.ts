import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { LessonFormat, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { LessonSeriesErrorCode } from "@workspace/contract/lesson/lesson-series.error-code";
import { ChangeScope, type CreateSeriesInputType, RepeatEnd } from "@workspace/contract/lesson/lesson-series.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonSeriesTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { profileTable } from "@workspace/database/schema/profile.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { ChangeLessonUseCase } from "#src/module/lesson/application/change-lesson.use-case";
import { CreateSeriesUseCase } from "#src/module/lesson/application/create-series.use-case";
import { ExtendSeriesUseCase } from "#src/module/lesson/application/extend-series.use-case";
import type { SeriesCreatedNoticeType } from "#src/module/lesson/application/port/lesson-series.port";
import type { SeriesLessonType } from "#src/module/lesson/domain/lesson-series.entity";
import { toOccurrenceStart } from "#src/module/lesson/domain/lesson-series.recurrence";
import {
  createSeriesTransaction,
  LessonSeriesDrizzleRepository,
} from "#src/module/lesson/infrastructure/lesson-series.drizzle.repository";
import { NotFoundError } from "#src/shared/error/app.error";
import { createLogger } from "#src/shared/log/app.logger";

const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const student: ActorType = { userId: "student-1", email: "leo@example.com", name: "Leo", role: UserRole.Student };
const otherTutor: ActorType = { userId: "tutor-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const toScope = (actor: ActorType): ScopeType => ({ actor, workspace: actor });

const DAY_MS = 86_400_000;
const MIA_ID = randomUUID();
const LEO_ID = randomUUID();
const GROUP_ID = randomUUID();
const EUR = "EUR" as const;

const toDate = (daysFromNow: number): string => new Date(Date.now() + daysFromNow * DAY_MS).toISOString().slice(0, 10);

const input: CreateSeriesInputType = {
  audience: { studentId: MIA_ID },
  isoWeekdays: [1, 2, 3, 4, 5, 6, 7],
  intervalWeeks: 1,
  startDate: toDate(1),
  startTime: "18:00",
  timeZone: "UTC",
  end: { kind: RepeatEnd.Count, count: 4 },
  durationMinutes: 60,
  format: LessonFormat.InPerson,
  meetUrl: null,
  price: 20_00,
  topic: null,
};

describe("lesson series", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let repository: LessonSeriesDrizzleRepository;
  let createSeries: CreateSeriesUseCase;
  let changeLesson: ChangeLessonUseCase;
  let extendSeries: ExtendSeriesUseCase;
  let notices: SeriesCreatedNoticeType[] = [];

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    const { modules } = createTestApp(db);
    const logger = createLogger("silent");
    const transaction = createSeriesTransaction(db, (tx) => ({
      people: {
        students: modules.student.api.bindTo(tx),
        groups: modules.group.api.bindTo(tx),
      },
      outbox: { rescheduleSweep: () => Promise.resolve() },
      notifyCreated: (notice) => {
        notices.push(notice);
        return Promise.resolve();
      },
      notifyChanged: () => Promise.resolve(),
      publish: () => Promise.resolve(),
      completeIfEnded: () => Promise.resolve(),
    }));
    repository = new LessonSeriesDrizzleRepository(db);
    createSeries = new CreateSeriesUseCase(transaction, (tutorId) =>
      modules.profile.api.findPreferences(tutorId).then((preferences) => preferences?.timeZone ?? null),
    );
    changeLesson = new ChangeLessonUseCase(transaction);
    extendSeries = new ExtendSeriesUseCase(transaction, repository, logger);

    await db
      .insert(userTable)
      .values([tutor, otherTutor, student].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    await db.insert(studentTable).values([
      { id: MIA_ID, tutorId: tutor.userId, name: "Mia", currency: EUR },
      { id: LEO_ID, tutorId: tutor.userId, userId: student.userId, name: "Leo", currency: EUR },
    ]);
    await db
      .insert(groupTable)
      .values({ id: GROUP_ID, tutorId: tutor.userId, name: "A2", lessonPrice: 15_00, currency: EUR });
    await db.insert(groupMemberTable).values([
      { groupId: GROUP_ID, studentId: MIA_ID },
      { groupId: GROUP_ID, studentId: LEO_ID, lessonPrice: 10_00 },
    ]);
  });

  beforeEach(async () => {
    notices = [];
    await database.db.delete(lessonTable);
    await database.db.delete(lessonSeriesTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  async function create(changes: Partial<CreateSeriesInputType> = {}): Promise<string> {
    const { id } = await createSeries.execute(toScope(tutor), { ...input, ...changes });
    const lesson = await repository.findLesson(tutor.userId, id);
    return lesson?.seriesId ?? "";
  }

  async function readLessons(): Promise<SeriesLessonType[]> {
    const series = await database.db.select({ id: lessonSeriesTable.id }).from(lessonSeriesTable);
    const lessons = await Promise.all(series.map(({ id }) => repository.listLessonsForUpdate(id)));
    return lessons.flat().sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  }

  async function pickLesson(index: number): Promise<SeriesLessonType> {
    const lesson = (await readLessons())[index];
    if (!lesson) throw new Error(`No lesson ${index}`);
    return lesson;
  }

  const readTopics = async () => (await readLessons()).map(({ topic }) => topic);

  it("saves the lessons with the prices of the group and its members", async () => {
    await create({ audience: { groupId: GROUP_ID }, price: 15_00 });

    const lessons = await readLessons();
    expect(lessons.map(({ seriesDate }) => seriesDate)).toEqual([1, 2, 3, 4].map(toDate));
    for (const { participants } of lessons) {
      expect(new Map(participants.map(({ studentId, price }) => [studentId, price]))).toEqual(
        new Map([
          [MIA_ID, 15_00],
          [LEO_ID, 10_00],
        ]),
      );
    }
  });

  it("tells the student about the first lessons in the order they happen", async () => {
    const daysToWednesday = [1, 2, 3, 4, 5, 6, 7].find((days) => new Date(toDate(days)).getUTCDay() === 3) ?? 0;
    await create({
      audience: { studentId: LEO_ID },
      isoWeekdays: [1, 3],
      startDate: toDate(daysToWednesday),
    });

    const dates = notices[0]?.series?.firstLessons.map(({ startsAt }) => startsAt.toISOString().slice(0, 10));
    expect(dates).toEqual([toDate(daysToWednesday), toDate(daysToWednesday + 5)]);
  });

  it("stores lessons in the tutor's saved time zone", async () => {
    await database.db.insert(profileTable).values({ userId: tutor.userId, locale: "en", timeZone: "Europe/Berlin" });
    try {
      await create({ timeZone: "UTC", startTime: "18:00" });
      const [lesson] = await readLessons();
      if (!lesson) throw new Error("No lesson");

      expect(lesson.startsAt.toISOString()).toBe(
        toOccurrenceStart({ startTime: "18:00", timeZone: "Europe/Berlin" }, lesson.seriesDate).toISOString(),
      );
    } finally {
      await database.db.delete(profileTable).where(eq(profileTable.userId, tutor.userId));
    }
  });

  it("does not create a series for the student or group of another tutor", async () => {
    for (const audience of [{ studentId: MIA_ID }, { groupId: GROUP_ID }]) {
      await expect(createSeries.execute(toScope(otherTutor), { ...input, audience })).rejects.toMatchObject({
        code: LessonErrorCode.AudienceNotFound,
      });
    }
    expect(await readLessons()).toEqual([]);
  });

  it("rejects a series that starts in the past or has no lessons", async () => {
    await expect(create({ startDate: toDate(-2) })).rejects.toMatchObject({ code: LessonSeriesErrorCode.StartsInPast });
    await expect(
      create({ startDate: toDate(3), end: { kind: RepeatEnd.Date, date: toDate(2) } }),
    ).rejects.toMatchObject({ code: LessonSeriesErrorCode.NoLessons });
  });

  it("extends an endless series once, even when two runs overlap, and from the series itself", async () => {
    await create({ isoWeekdays: [1], end: { kind: RepeatEnd.Never }, topic: "Speaking" });
    const before = await readLessons();
    const last = await pickLesson(before.length - 1);
    await changeLesson.execute(toScope(tutor), {
      id: last.id,
      scope: ChangeScope.Lesson,
      changes: { topic: "Final exam" },
    });

    const inFourWeeks = new Date(Date.now() + 28 * DAY_MS);
    await Promise.all([extendSeries.execute(inFourWeeks), extendSeries.execute(inFourWeeks)]);

    const added = (await readLessons()).slice(before.length);
    expect(added.map(({ topic }) => topic)).toEqual(Array.from({ length: 4 }, () => "Speaking"));
  });

  it("does not extend a series that has all its lessons", async () => {
    await create();
    await create({ end: { kind: RepeatEnd.Date, date: toDate(5) } });
    const before = await readLessons();

    await extendSeries.execute(new Date(Date.now() + 60 * DAY_MS));

    expect(await readLessons()).toEqual(before);
  });

  it.each([
    [ChangeScope.Lesson, [null, null, "New", null]],
    [ChangeScope.Following, [null, null, "New", "New"]],
    [ChangeScope.Series, ["New", "New", "New", "New"]],
  ])("changes the lessons of the scope %s", async (scope, topics) => {
    await create();
    const { id } = await pickLesson(2);

    await changeLesson.execute(toScope(tutor), { id, scope, changes: { topic: "New" } });

    expect(await readTopics()).toEqual(topics);
  });

  it("does not change completed lessons with the whole series", async () => {
    await create();
    const completed = await pickLesson(0);
    await database.db
      .update(lessonTable)
      .set({ status: LessonStatus.Completed })
      .where(eq(lessonTable.id, completed.id));

    await changeLesson.execute(toScope(tutor), {
      id: completed.id,
      scope: ChangeScope.Series,
      changes: { price: { price: 30_00, currency: EUR }, durationMinutes: 90 },
    });

    const [first, second] = await readLessons();
    expect(first).toEqual({ ...completed, status: LessonStatus.Completed });
    expect(second?.participants).toEqual([{ studentId: MIA_ID, price: 30_00, currency: EUR }]);
    expect(second && second.endsAt.getTime() - second.startsAt.getTime()).toBe(90 * 60_000);
    await expect(
      changeLesson.execute(toScope(tutor), { id: completed.id, scope: ChangeScope.Lesson, changes: { topic: "New" } }),
    ).rejects.toMatchObject({ code: LessonSeriesErrorCode.NothingToChange });
  });

  it("answers the same for a lesson of another tutor and for a missing one", async () => {
    await create();
    const { id } = await pickLesson(0);

    for (const scope of Object.values(ChangeScope)) {
      const change = (lessonId: string) =>
        changeLesson
          .execute(toScope(otherTutor), { id: lessonId, scope, changes: { topic: "Stolen" } })
          .catch((err: unknown) => err);
      const foreign = await change(id);
      expect(foreign).toBeInstanceOf(NotFoundError);
      expect(foreign).toEqual(await change(randomUUID()));
    }
    expect(await readTopics()).toEqual([null, null, null, null]);
  });

  it("applies parallel changes from different lessons one after another", async () => {
    await create();
    const [second, third] = [await pickLesson(1), await pickLesson(2)];

    await Promise.all([
      changeLesson.execute(toScope(tutor), {
        id: second.id,
        scope: ChangeScope.Following,
        changes: { topic: "New" },
      }),
      changeLesson.execute(toScope(tutor), {
        id: third.id,
        scope: ChangeScope.Following,
        changes: { durationMinutes: 30 },
      }),
    ]);

    const lessons = await readLessons();
    expect(lessons.map(({ topic }) => topic)).toEqual([null, "New", "New", "New"]);
    expect(lessons.map(({ startsAt, endsAt }) => (endsAt.getTime() - startsAt.getTime()) / 60_000)).toEqual([
      60, 60, 30, 30,
    ]);
    expect(new Set(lessons.map(({ seriesId }) => seriesId)).size).toBe(3);
  });
});
