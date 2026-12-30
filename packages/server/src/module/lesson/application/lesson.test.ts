import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { type CreateLessonInputType, LessonFormat, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import type { TransactionType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { busySlotTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { tutorSettingsTable } from "@workspace/database/schema/profile.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { createTransactionalEventBus } from "#src/shared/event/event.bus";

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
const SOFIA_ID = randomUUID();
const GROUP_ID = randomUUID();
const HOUR_MS = 3_600_000;

const inHours = (hours: number) => new Date(Date.now() + hours * HOUR_MS);

describe("lessons", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = createTestApp(database.db);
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
    await db.delete(busySlotTable);
    await db.delete(chargeTable);
    await db.delete(lessonTable);
    await db.delete(groupTable);
    await db.delete(studentTable);
    await db.insert(studentTable).values([
      { id: MIA_ID, tutorId: tutor.userId, userId: mia.userId, name: "Mia Novak", currency: "EUR" },
      { id: LEO_ID, tutorId: tutor.userId, userId: leo.userId, name: "Leo Brown", currency: "EUR" },
      { id: SOFIA_ID, tutorId: tutor.userId, name: "Sofia", currency: "PLN" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: GROUP_ID, tutorId: tutor.userId, name: "English A2", lessonPrice: 15_00, currency: "EUR" });
    await db.insert(groupMemberTable).values([
      { groupId: GROUP_ID, studentId: MIA_ID },
      { groupId: GROUP_ID, studentId: SOFIA_ID, lessonPrice: 0 },
    ]);
  });

  afterAll(async () => {
    await database.drop();
  });

  const create = async (input: Partial<CreateLessonInputType> = {}, actor = tutor, workspace = actor) => {
    const { id } = await app.lessonsAs(actor, workspace).create({
      studentId: input.groupId ? null : MIA_ID,
      groupId: null,
      startsAt: inHours(24),
      durationMinutes: 60,
      price: 20_00,
      format: LessonFormat.InPerson,
      ...input,
    });
    return id;
  };

  const readPrices = async (id: string) => {
    const { participants } = await app.lessonsAs(tutor).get({ id });
    return Object.fromEntries(participants.map(({ name, price, currency }) => [name, `${price} ${currency}`]));
  };

  const publishMember = (
    type: "group.memberAdded" | "group.memberRemoved",
    studentId: string,
    beforeCommit?: () => Promise<void>,
  ) => {
    const bus = createTransactionalEventBus<TransactionType>();
    bus.subscribe(app.modules.lesson.events);
    return database.db.transaction(async (tx) => {
      if (type === "group.memberAdded") {
        await tx.insert(groupMemberTable).values({ groupId: GROUP_ID, studentId });
      } else {
        await tx
          .delete(groupMemberTable)
          .where(and(eq(groupMemberTable.groupId, GROUP_ID), eq(groupMemberTable.studentId, studentId)));
      }
      await bus.publish(tx, { type, actorId: tutor.userId, groupId: GROUP_ID, studentId });
      await beforeCommit?.();
    });
  };

  describe("creating", () => {
    it("shows the new lesson to the student at once, scheduled and with their price", async () => {
      const id = await create();

      const { items } = await app.lessonsAs(mia).list({ period: "upcoming" });

      expect(items).toMatchObject([{ id, title: tutor.name, status: LessonStatus.Scheduled }]);
      expect(await app.lessonsAs(mia).get({ id })).toMatchObject({
        isTutor: false,
        participants: [{ name: "Mia Novak", price: 20_00, currency: "EUR" }],
      });
    });

    it("fixes the price of every member, and a later change of the group does not touch it", async () => {
      const id = await create({ groupId: GROUP_ID });

      await database.db.update(groupTable).set({ lessonPrice: 99_00 });

      expect(await readPrices(id)).toEqual({ "Mia Novak": "2000 EUR", Sofia: "0 PLN" });
    });

    it("refuses a student or a group of another tutor, as if they did not exist", async () => {
      for (const input of [{}, { groupId: GROUP_ID }, { studentId: randomUUID() }]) {
        await expect(create(input, otherTutor)).rejects.toMatchObject({
          data: { code: LessonErrorCode.AudienceNotFound },
        });
      }
      expect(await database.db.$count(lessonTable)).toBe(0);
    });

    it("lets an admin create only in the workspace of the tutor, and never a student", async () => {
      const id = await create({}, admin, tutor);

      expect(await app.lessonsAs(tutor).get({ id })).toMatchObject({ title: "Mia Novak" });
      await expect(create({}, admin)).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(create({}, mia)).rejects.toMatchObject({ code: "FORBIDDEN" });
    });

    it("refuses an archived student and leaves archived members out of a group lesson", async () => {
      await database.db.update(studentTable).set({ archivedAt: new Date() }).where(eq(studentTable.id, MIA_ID));

      await expect(create()).rejects.toMatchObject({ data: { code: LessonErrorCode.StudentArchived } });
      expect(await readPrices(await create({ groupId: GROUP_ID }))).toEqual({ Sofia: "0 PLN" });
    });

    it("allows a call in Uroko for 9 students, not for 10", async () => {
      const addStudents = async (count: number) => {
        const ids = Array.from({ length: count }, () => randomUUID());
        await database.db
          .insert(studentTable)
          .values(ids.map((id) => ({ id, tutorId: tutor.userId, name: "Student", currency: "EUR" })));
        await database.db.insert(groupMemberTable).values(ids.map((studentId) => ({ groupId: GROUP_ID, studentId })));
      };
      const call = { groupId: GROUP_ID, format: LessonFormat.Uroko };

      await addStudents(7);
      await create(call);
      await expect(publishMember("group.memberAdded", LEO_ID)).rejects.toMatchObject({
        code: LessonErrorCode.GroupTooLarge,
      });
      await addStudents(1);
      await expect(create(call)).rejects.toMatchObject({ data: { code: LessonErrorCode.GroupTooLarge } });
      await create({ ...call, format: LessonFormat.Meet });
    });
  });

  describe("members of the group", () => {
    it("puts a new member into upcoming lessons only", async () => {
      const past = await create({ groupId: GROUP_ID, startsAt: inHours(-48) });
      const upcoming = await create({ groupId: GROUP_ID });
      const cancelled = await create({ groupId: GROUP_ID });
      await database.db.update(lessonTable).set({ status: "cancelled" }).where(eq(lessonTable.id, cancelled));

      await publishMember("group.memberAdded", LEO_ID);

      expect(await readPrices(past)).not.toHaveProperty("Leo Brown");
      expect(await readPrices(cancelled)).not.toHaveProperty("Leo Brown");
      expect(await readPrices(upcoming)).toMatchObject({ "Leo Brown": "1500 EUR", "Mia Novak": "2000 EUR" });
    });

    it("takes a removed member out of upcoming lessons and keeps the past ones in their history", async () => {
      const past = await create({ groupId: GROUP_ID, startsAt: inHours(-48) });
      const upcoming = await create({ groupId: GROUP_ID });

      await publishMember("group.memberRemoved", MIA_ID);

      expect(await readPrices(upcoming)).toEqual({ Sofia: "0 PLN" });
      await expect(app.lessonsAs(mia).get({ id: upcoming })).rejects.toMatchObject({ code: "NOT_FOUND" });
      expect(await app.lessonsAs(mia).get({ id: past })).toMatchObject({ access: "history" });
    });

    it("does not lose a member whose joining is not committed yet when a lesson is created", async () => {
      let creating = Promise.resolve("");

      await publishMember("group.memberAdded", LEO_ID, async () => {
        creating = create({ groupId: GROUP_ID });
        await setTimeout(300);
      });

      expect(await readPrices(await creating)).toHaveProperty("Leo Brown");
    });
  });

  describe("reading", () => {
    it("shows a student only their own row, and a tutor all of them", async () => {
      const id = await create({ groupId: GROUP_ID });

      const own = await app.lessonsAs(mia).get({ id });

      expect(own.participants.map(({ name }) => name)).toEqual(["Mia Novak"]);
      expect((await app.lessonsAs(tutor).get({ id })).participants).toHaveLength(2);
    });

    it("answers the same about a foreign lesson and a missing one", async () => {
      const id = await create();

      for (const [stranger, lessonId] of [
        [otherTutor, id],
        [leo, id],
        [tutor, randomUUID()],
      ] as const) {
        await expect(app.lessonsAs(stranger).get({ id: lessonId })).rejects.toMatchObject({
          code: "NOT_FOUND",
          data: { code: LessonErrorCode.NotFound },
        });
      }
    });

    it("lists only the lessons of the workspace, also when a foreign student is asked for", async () => {
      await create();

      expect((await app.lessonsAs(otherTutor).list({ period: "upcoming" })).items).toEqual([]);
      expect((await app.lessonsAs(otherTutor).list({ period: "upcoming", studentId: MIA_ID })).items).toEqual([]);
      expect((await app.lessonsAs(leo).list({ period: "upcoming" })).items).toEqual([]);
      expect((await app.lessonsAs(leo).list({ period: "upcoming", studentId: MIA_ID })).items).toEqual([]);
      expect((await app.lessonsAs(admin, tutor).list({ period: "upcoming" })).items).toHaveLength(1);
    });

    it("hides everything from a disconnected student", async () => {
      const id = await create();
      await database.db.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, MIA_ID));

      expect((await app.lessonsAs(mia).list({ period: "upcoming" })).items).toEqual([]);
      await expect(app.lessonsAs(mia).get({ id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    });

    it("pages upcoming lessons from the nearest and past ones from the latest, together with group lessons", async () => {
      const [second, first, last] = [
        await create({ startsAt: inHours(20) }),
        await create({ startsAt: inHours(10), groupId: GROUP_ID }),
        await create({ startsAt: inHours(30) }),
      ];
      const [older, latest] = [await create({ startsAt: inHours(-30) }), await create({ startsAt: inHours(-20) })];
      await create({ studentId: LEO_ID });
      const readAll = async (period: "upcoming" | "past") => {
        const ids: string[] = [];
        let cursor: string | undefined;
        do {
          const page = await app.lessonsAs(tutor).list({ period, studentId: MIA_ID, limit: 1, cursor });
          ids.push(...page.items.map(({ id }) => id));
          cursor = page.nextCursor ?? undefined;
        } while (cursor !== undefined && ids.length < 10);
        return ids;
      };

      expect(await readAll("upcoming")).toEqual([first, second, last]);
      expect(await readAll("past")).toEqual([latest, older]);
    });
  });

  describe("overlaps", () => {
    const at = (time: string) => new Date(`2027-03-01T${time}:00Z`);
    const findTitles = async (time: string, actor = tutor) =>
      (await app.lessonsAs(actor).findOverlaps({ startsAt: at(time), durationMinutes: 60 })).map(({ title }) => title);

    beforeEach(async () => {
      await create({ startsAt: at("10:30") });
      await create({ startsAt: at("10:45"), groupId: GROUP_ID });
      await database.db.insert(busySlotTable).values({
        id: randomUUID(),
        tutorId: tutor.userId,
        startsAt: at("09:00"),
        endsAt: at("10:15"),
        title: "Dentist",
      });
    });

    it("finds lessons and busy time that cross the chosen time, but not those that only touch it", async () => {
      expect(await findTitles("10:00")).toEqual(["Dentist", "Mia Novak", "English A2"]);
      expect(await findTitles("08:00")).toEqual([]);
      expect(await findTitles("11:45")).toEqual([]);
    });

    it("ignores cancelled lessons and never shows them to another tutor or a student", async () => {
      await database.db.update(lessonTable).set({ status: "cancelled" });

      expect(await findTitles("10:00")).toEqual(["Dentist"]);
      expect(await findTitles("10:00", otherTutor)).toEqual([]);
      await expect(findTitles("10:00", mia)).rejects.toMatchObject({ code: "FORBIDDEN" });
    });

    it("does not stop the tutor from saving", async () => {
      await create({ startsAt: at("10:00") });

      expect(await findTitles("10:00")).toHaveLength(4);
    });
  });

  it("fills a new lesson in with the tutor's settings", async () => {
    expect(await app.lessonsAs(tutor).defaults()).toEqual({ durationMinutes: 60, price: null });

    await database.db
      .insert(tutorSettingsTable)
      .values({ userId: tutor.userId, currency: "EUR", lessonPrice: 25_00, lessonDurationMinutes: 45 });

    expect(await app.lessonsAs(tutor).defaults()).toEqual({
      durationMinutes: 45,
      price: { amount: 25_00, currency: "EUR" },
    });
  });
});
