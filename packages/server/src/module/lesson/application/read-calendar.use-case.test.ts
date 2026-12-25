import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { type CalendarInputType, calendarInputSchema } from "@workspace/contract/lesson/calendar.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { groupTable } from "@workspace/database/schema/group.schema";
import { busySlotTable, lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createGroupModule } from "#src/module/group/group.api";
import { ReadCalendarUseCase } from "#src/module/lesson/application/read-calendar.use-case";
import { BusySlotDrizzleRepository } from "#src/module/lesson/infrastructure/busy-slot.drizzle.repository";
import { CalendarDrizzleRepository } from "#src/module/lesson/infrastructure/calendar.drizzle.repository";
import { createStudentModule } from "#src/module/student/student.api";

const toActor = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: `Name of ${userId}`,
  role,
});
const tutor = toActor("tutor-1", UserRole.Tutor);
const otherTutor = toActor("tutor-2", UserRole.Tutor);
const mia = toActor("mia", UserRole.Student);
const admin = toActor("admin-1", UserRole.Admin);
const ACTORS = [tutor, otherTutor, mia, admin];
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });
const at = (time: string) => new Date(`2027-03-01T${time}:00Z`);
const DAY = { from: at("00:00"), to: at("23:59") };

type NewLessonType = { tutorId?: string; start: string; topic: string; studentIds: string[]; groupId?: string };

describe("ReadCalendarUseCase", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let useCase: ReadCalendarUseCase;
  let ids: Record<"miaCard" | "leoCard" | "miaOtherCard" | "group", string>;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db
      .insert(userTable)
      .values(ACTORS.map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    const student = createStudentModule({ db });
    const group = createGroupModule({ db, modules: () => ({ student }) });
    useCase = new ReadCalendarUseCase(new CalendarDrizzleRepository(db), new BusySlotDrizzleRepository(db), () => ({
      users: { findWorkspace: (userId) => Promise.resolve(ACTORS.find((actor) => actor.userId === userId) ?? null) },
      students: student.api,
      groups: group.api,
    }));
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(lessonTable);
    await db.delete(busySlotTable);
    await db.delete(groupTable);
    await db.delete(studentTable);
    ids = { miaCard: randomUUID(), leoCard: randomUUID(), miaOtherCard: randomUUID(), group: randomUUID() };
    await db.insert(studentTable).values([
      { id: ids.miaCard, tutorId: tutor.userId, userId: mia.userId, name: "Mia", currency: "EUR" },
      { id: ids.leoCard, tutorId: tutor.userId, name: "Leo", currency: "EUR" },
      { id: ids.miaOtherCard, tutorId: otherTutor.userId, userId: mia.userId, name: "Mia N.", currency: "EUR" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: ids.group, tutorId: tutor.userId, name: "Spanish A1", lessonPrice: 10_00, currency: "EUR" });
    await saveLesson({ start: "09:00", topic: "mia", studentIds: [ids.miaCard] });
    await saveLesson({ start: "10:00", topic: "leo", studentIds: [ids.leoCard] });
    await saveLesson({ start: "11:00", topic: "group", studentIds: [ids.miaCard, ids.leoCard], groupId: ids.group });
    await saveLesson({
      tutorId: otherTutor.userId,
      start: "12:00",
      topic: "mia elsewhere",
      studentIds: [ids.miaOtherCard],
    });
    await db.insert(busySlotTable).values(
      [tutor, otherTutor].map(({ userId }) => ({
        id: randomUUID(),
        tutorId: userId,
        startsAt: at("15:00"),
        endsAt: at("16:00"),
        title: `Dentist of ${userId}`,
      })),
    );
  });

  afterAll(async () => {
    await database.drop();
  });

  async function saveLesson({ tutorId = tutor.userId, start, topic, studentIds, groupId }: NewLessonType) {
    const id = randomUUID();
    await database.db.insert(lessonTable).values({
      id,
      tutorId,
      studentId: groupId ? null : studentIds[0],
      groupId,
      startsAt: at(start),
      endsAt: new Date(at(start).getTime() + 3_600_000),
      format: "uroko",
      topic,
    });
    await database.db
      .insert(lessonParticipantTable)
      .values(studentIds.map((studentId) => ({ lessonId: id, studentId, price: 10_00, currency: "EUR" })));
  }

  async function read(scope: ScopeType, filter: Partial<CalendarInputType> = {}) {
    const { lessons, busySlots } = await useCase.execute(scope, { ...DAY, ...filter });
    return {
      lessons: lessons.map(({ topic, name }) => `${topic}: ${name}`),
      busySlots: busySlots.map(({ title }) => title),
    };
  }

  it("shows a tutor their own lessons and busy time, and the same to an admin in their workspace", async () => {
    const expected = {
      lessons: ["mia: Mia", "leo: Leo", "group: Spanish A1"],
      busySlots: ["Dentist of tutor-1"],
    };

    expect(await read(toScope(tutor))).toEqual(expected);
    expect(await read(toScope(admin, tutor))).toEqual(expected);
  });

  it("shows a student only their lessons with every tutor and never busy time", async () => {
    expect(await read(toScope(mia))).toEqual({
      lessons: ["mia: Name of tutor-1", "group: Spanish A1", "mia elsewhere: Name of tutor-2"],
      busySlots: [],
    });
  });

  it("hides the lessons of a tutor who disconnected the student, but not those of an archived one", async () => {
    const { db } = database;
    await db.update(studentTable).set({ archivedAt: new Date() }).where(eq(studentTable.id, ids.miaCard));
    await db.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, ids.miaOtherCard));

    expect((await read(toScope(mia))).lessons).toEqual(["mia: Name of tutor-1", "group: Spanish A1"]);
  });

  it("filters by a student, with their group lessons, and by a group", async () => {
    expect((await read(toScope(tutor), { studentId: ids.leoCard })).lessons).toEqual(["leo: Leo", "group: Spanish A1"]);
    expect((await read(toScope(tutor), { groupId: ids.group })).lessons).toEqual(["group: Spanish A1"]);
  });

  it("does not open someone else's lessons through a filter", async () => {
    expect((await read(toScope(tutor), { studentId: ids.miaOtherCard })).lessons).toEqual([]);
    expect((await read(toScope(mia), { studentId: ids.leoCard })).lessons).toEqual(["group: Spanish A1"]);
  });

  it("includes a lesson that crosses the edge of the range", async () => {
    expect((await read(toScope(tutor), { from: at("09:30"), to: at("10:00") })).lessons).toEqual(["mia: Mia"]);
  });

  it("refuses a range that is too long", () => {
    const range = { from: "2027-01-01T00:00:00Z", to: "2028-01-01T00:00:00Z" };

    expect(calendarInputSchema.safeParse(range).success).toBe(false);
  });
});
