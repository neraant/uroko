import { randomUUID } from "node:crypto";
import { createRouterClient } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { LessonAccess, LessonFormat, type LessonFormatType } from "@workspace/contract/lesson/lesson.schema";
import { type CreateSeriesInputType, RepeatEnd } from "@workspace/contract/lesson/lesson-series.schema";
import { StudentErrorCode } from "@workspace/contract/student/student.error-code";
import { userTable } from "@workspace/database/schema/auth.schema";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonSeriesTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { createLogger } from "#src/shared/log/app.logger";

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
const GROUP_ID = randomUUID();
const DAY_MS = 86_400_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY_MS);

describe("archiving and restoring a student", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;
  let notify: ReturnType<typeof spyOnNotify>;

  const spyOnNotify = () => vi.spyOn(app.modules.notification.api, "notify");
  const studentsAs = (actor: ActorType, workspace = actor) =>
    createRouterClient(app.modules.student.router, {
      context: {
        headers: new Headers(),
        logger: createLogger("silent"),
        openScope: () => Promise.resolve({ actor, workspace }),
      },
    });

  beforeAll(async () => {
    database = await createTestDatabase();
    app = createTestApp(database.db);
    notify = spyOnNotify();
    await database.db.insert(userTable).values(
      [tutor, otherTutor, mia, leo, admin].map(({ userId, email, name, role }) => ({
        id: userId,
        email,
        name,
        role,
      })),
    );
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(chargeTable);
    await db.delete(lessonTable);
    await db.delete(lessonSeriesTable);
    await db.delete(groupTable);
    await db.delete(studentTable);
    await db.insert(studentTable).values([
      { id: MIA_ID, tutorId: tutor.userId, userId: mia.userId, name: "Mia Novak", currency: "EUR", notes: "Shy" },
      { id: LEO_ID, tutorId: tutor.userId, userId: leo.userId, name: "Leo Weber", currency: "EUR" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: GROUP_ID, tutorId: tutor.userId, name: "English A2", lessonPrice: 15_00, currency: "EUR" });
    await db.insert(groupMemberTable).values([MIA_ID, LEO_ID].map((studentId) => ({ groupId: GROUP_ID, studentId })));
    notify.mockClear();
  });

  afterAll(async () => {
    await database.drop();
  });

  async function plan(
    audience: { studentId: string; groupId: null } | { studentId: null; groupId: string },
    startsAt = inDays(1),
    format: LessonFormatType = LessonFormat.InPerson,
  ): Promise<string> {
    const { id } = await app
      .lessonsAs(tutor)
      .create({ ...audience, startsAt, durationMinutes: 60, price: 20_00, format });
    return id;
  }
  const planForMia = (startsAt?: Date) => plan({ studentId: MIA_ID, groupId: null }, startsAt);
  const planForGroup = (format?: LessonFormatType) => plan({ studentId: null, groupId: GROUP_ID }, inDays(2), format);

  async function planSeries(audience: CreateSeriesInputType["audience"]): Promise<void> {
    await app.lessonsAs(tutor).createSeries({
      audience,
      isoWeekdays: [1],
      intervalWeeks: 1,
      startDate: inDays(1).toISOString().slice(0, 10),
      startTime: "18:00",
      timeZone: "UTC",
      end: { kind: RepeatEnd.Never },
      durationMinutes: 60,
      format: LessonFormat.InPerson,
      meetUrl: null,
      price: 20_00,
      topic: null,
    });
  }

  const archive = (cancelLessons: boolean) => studentsAs(tutor).archive({ id: MIA_ID, cancelLessons });
  const restore = () => studentsAs(tutor).restore({ id: MIA_ID });
  const readStatus = async (id: string) => (await app.lessonsAs(tutor).get({ id })).status;
  const readParticipants = async (lessonId: string) => {
    const rows = await database.db
      .select()
      .from(lessonParticipantTable)
      .where(eq(lessonParticipantTable.lessonId, lessonId));
    return rows.map(({ studentId }) => studentId).toSorted();
  };
  const countLessons = () => database.db.$count(lessonTable);
  const listNames = async (status: "active" | "archived") =>
    (await studentsAs(tutor).list({ status })).items.map(({ name }) => name).toSorted();

  async function sweep(now: Date): Promise<void> {
    for (const { name, run } of app.modules.lesson.sweep) {
      if (name === "extend-series") await run(now);
    }
  }

  it("moves the student between the lists and keeps the card, past lessons and debt", async () => {
    const past = await planForMia(inDays(-1));

    expect((await archive(true)).archivedAt).toBeInstanceOf(Date);

    expect(await listNames("active")).toEqual(["Leo Weber"]);
    expect((await studentsAs(tutor).options()).map(({ id }) => id)).toEqual([LEO_ID]);
    const { items } = await studentsAs(tutor).list({ status: "archived" });
    expect(items).toMatchObject([{ id: MIA_ID, debt: { amount: 20_00, currency: "EUR" } }]);
    expect(await readStatus(past)).toBe("completed");

    expect(await restore()).toMatchObject({ archivedAt: null, notes: "Shy" });

    expect(await listNames("active")).toEqual(["Leo Weber", "Mia Novak"]);
    const active = await studentsAs(tutor).list({ search: "mia" });
    expect(active.items).toMatchObject([{ debt: { amount: 20_00, currency: "EUR" } }]);
    expect(await readStatus(past)).toBe("completed");
  });

  it("leaves past lessons open to the student for reading only, until the restoring", async () => {
    const past = await planForMia(inDays(-1));

    await archive(true);
    expect(await app.lessonsAs(mia).get({ id: past })).toMatchObject({ access: LessonAccess.ReadOnly });

    await restore();
    expect(await app.lessonsAs(mia).get({ id: past })).toMatchObject({ access: LessonAccess.Full });
  });

  it("counts the lessons ahead, own and with a group", async () => {
    await planForMia(inDays(-1));
    await planForMia();
    const cancelled = await planForMia(inDays(3));
    await app.lessonsAs(tutor).cancel({ id: cancelled, scope: "lesson" });
    await planForGroup();
    await planForGroup();

    expect(await studentsAs(tutor).countUpcomingLessons({ id: MIA_ID })).toEqual({ individual: 1, group: 2 });
  });

  it("cancels own lessons without a charge, leaves group lessons and tells the student once", async () => {
    const [first, second] = [await planForMia(), await planForMia(inDays(3))];
    const shared = await planForGroup();
    const leos = await plan({ studentId: LEO_ID, groupId: null });
    notify.mockClear();

    await archive(true);

    expect(await Promise.all([first, second, shared, leos].map(readStatus))).toEqual([
      "cancelled",
      "cancelled",
      "scheduled",
      "scheduled",
    ]);
    expect(await readParticipants(shared)).toEqual([LEO_ID]);
    expect(await database.db.$count(chargeTable)).toBe(0);
    expect(notify.mock.calls.map(([, { userId, data }]) => ({ userId, data }))).toMatchObject([
      { userId: mia.userId, data: { change: "cancelled", lesson: { id: first }, isSeries: true } },
    ]);
  });

  it.each([true, false])("stops an endless series when cancelling lessons is %s", async (cancelLessons) => {
    await planSeries({ studentId: MIA_ID });
    const planned = await countLessons();

    await archive(cancelLessons);
    await sweep(inDays(60));
    await restore();
    await sweep(inDays(60));

    expect(await countLessons()).toBe(planned);
    const scheduled = await database.db.$count(lessonTable, eq(lessonTable.status, "scheduled"));
    expect(scheduled).toBe(cancelLessons ? 0 : planned);
  });

  it("keeps the planned lessons when the tutor does not cancel them", async () => {
    const [own, shared] = [await planForMia(), await planForGroup()];
    notify.mockClear();

    await archive(false);

    expect(await readStatus(own)).toBe("scheduled");
    expect(await readParticipants(shared)).toEqual([MIA_ID, LEO_ID].toSorted());
    expect(notify).not.toHaveBeenCalled();
  });

  it("keeps an archived student out of new lessons, and brings them back to their group", async () => {
    await archive(false);
    await expect(planForMia()).rejects.toMatchObject({ data: { code: LessonErrorCode.StudentArchived } });
    const shared = await planForGroup();
    await planSeries({ groupId: GROUP_ID });
    const inLessons = () => database.db.$count(lessonParticipantTable, eq(lessonParticipantTable.studentId, MIA_ID));
    expect(await readParticipants(shared)).toEqual([LEO_ID]);
    expect(await inLessons()).toBe(0);

    await restore();

    expect(await inLessons()).toBe(await countLessons());
  });

  it("does not restore a student into a group call that is full", async () => {
    await archive(true);
    const others = Array.from({ length: 8 }, () => randomUUID());
    await database.db
      .insert(studentTable)
      .values(others.map((id) => ({ id, tutorId: tutor.userId, name: "Guest", currency: "EUR" })));
    await database.db.insert(groupMemberTable).values(others.map((studentId) => ({ groupId: GROUP_ID, studentId })));
    await planForGroup(LessonFormat.Uroko);

    await expect(restore()).rejects.toMatchObject({ data: { code: LessonErrorCode.GroupTooLarge } });

    expect(await listNames("archived")).toEqual(["Mia Novak"]);
  });

  it("changes nothing when repeated, also by two requests at once", async () => {
    await planForMia();
    notify.mockClear();

    const [one, two] = await Promise.all([archive(true), archive(true)]);

    expect(one.archivedAt).toEqual(two.archivedAt);
    expect(notify).toHaveBeenCalledTimes(1);
    await restore();
    expect(await restore()).toMatchObject({ archivedAt: null });
  });

  it("does not deadlock with a lesson that is cancelled with a charge at the same moment", async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const id = await planForMia();
      const [archived] = await Promise.allSettled([
        archive(true),
        app.lessonsAs(tutor).cancel({ id, scope: "lesson", isCharged: true }),
      ]);
      expect(archived.status).toBe("fulfilled");
      expect(await readStatus(id)).toBe("cancelled");
      await restore();
    }
  });

  it("saves nothing if another module fails", async () => {
    const id = await planForMia();
    notify.mockRejectedValueOnce(new Error("notification failed"));

    await expect(archive(true)).rejects.toThrow();

    expect(await listNames("archived")).toEqual([]);
    expect(await readStatus(id)).toBe("scheduled");
  });

  it("is closed to another tutor, an admin without the workspace and the student", async () => {
    const id = await planForMia();
    const notFound = { data: { code: StudentErrorCode.NotFound } };

    const call = (actor: ActorType, studentId = MIA_ID) => [
      () => studentsAs(actor).archive({ id: studentId, cancelLessons: true }),
      () => studentsAs(actor).restore({ id: studentId }),
      () => studentsAs(actor).countUpcomingLessons({ id: studentId }),
    ];
    for (const attempt of [...call(otherTutor), ...call(tutor, randomUUID())]) {
      await expect(attempt()).rejects.toMatchObject(notFound);
    }
    for (const attempt of [...call(admin), ...call(mia)]) {
      await expect(attempt()).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
    expect(await listNames("archived")).toEqual([]);
    expect(await readStatus(id)).toBe("scheduled");
  });

  it("works for an admin in the workspace of the tutor", async () => {
    await studentsAs(admin, tutor).archive({ id: MIA_ID, cancelLessons: true });
    expect(await listNames("archived")).toEqual(["Mia Novak"]);

    await studentsAs(admin, tutor).restore({ id: MIA_ID });
    expect(await listNames("archived")).toEqual([]);
  });
});
