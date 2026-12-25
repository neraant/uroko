import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createGroupModule } from "#src/module/group/group.api";
import { createLessonModule, type LessonApiType } from "#src/module/lesson/lesson.api";
import { createProfileModule } from "#src/module/profile/profile.api";
import { createStudentModule } from "#src/module/student/student.api";
import { createTransactionalEventBus } from "#src/shared/event/event.bus";

const HOUR_MS = 3_600_000;

const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const otherTutor: ActorType = { userId: "tutor-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const mia: ActorType = { userId: "mia", email: "mia@example.com", name: "Mia", role: UserRole.Student };
const leo: ActorType = { userId: "leo", email: "leo@example.com", name: "Leo", role: UserRole.Student };
const admin: ActorType = { userId: "admin-1", email: "admin@example.com", name: "Admin", role: UserRole.Admin };
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });

describe("lesson for other modules", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let lessons: LessonApiType;
  let miaId: string;
  let leoId: string;
  let groupId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    const deps = { db, publish: createTransactionalEventBus().publish, modules: () => modules };
    const modules = {
      student: createStudentModule(deps),
      group: createGroupModule(deps),
      lesson: createLessonModule(deps),
      profile: createProfileModule(deps),
    };
    lessons = modules.lesson.api;
    await db.insert(userTable).values(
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
    await db.delete(lessonTable);
    await db.delete(groupTable);
    await db.delete(studentTable);
    miaId = randomUUID();
    leoId = randomUUID();
    groupId = randomUUID();
    await db.insert(studentTable).values([
      { id: miaId, tutorId: tutor.userId, userId: mia.userId, name: "Mia", currency: "EUR" },
      { id: leoId, tutorId: tutor.userId, userId: leo.userId, name: "Leo", currency: "EUR" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: groupId, tutorId: tutor.userId, name: "A2", lessonPrice: 15_00, currency: "EUR" });
    await db.insert(groupMemberTable).values({ groupId, studentId: miaId });
  });

  afterAll(async () => {
    await database.drop();
  });

  async function addLesson(
    audience: { studentId: string } | { groupId: string },
    { startsInHours = 1, status }: { startsInHours?: number; status?: "completed" | "cancelled" } = {},
  ): Promise<string> {
    const id = randomUUID();
    const startsAt = new Date(Date.now() + startsInHours * HOUR_MS);
    await database.db.insert(lessonTable).values({
      id,
      tutorId: tutor.userId,
      ...audience,
      startsAt,
      endsAt: new Date(startsAt.getTime() + HOUR_MS),
      format: "uroko",
      status,
    });
    await database.db.insert(lessonParticipantTable).values({
      lessonId: id,
      studentId: "studentId" in audience ? audience.studentId : miaId,
      price: 15_00,
      currency: "EUR",
    });
    return id;
  }

  const updateMia = (changes: Partial<typeof studentTable.$inferInsert>) =>
    database.db.update(studentTable).set(changes).where(eq(studentTable.id, miaId));

  it("opens a lesson to its tutor, its student and an admin in their workspace", async () => {
    const id = await addLesson({ studentId: miaId });

    expect(await lessons.open(toScope(tutor), id)).toMatchObject({ access: "full", studentId: null });
    expect(await lessons.open(toScope(mia), id)).toMatchObject({ access: "full", studentId: miaId });
    expect(await lessons.open(toScope(admin, mia), id)).toMatchObject({ access: "full", studentId: miaId });
  });

  it("answers the same about a foreign lesson and a missing one", async () => {
    const id = await addLesson({ groupId });

    for (const stranger of [otherTutor, leo, admin]) {
      expect(await lessons.open(toScope(stranger), id)).toBeNull();
    }
    expect(await lessons.open(toScope(tutor), randomUUID())).toBeNull();
  });

  it("closes a lesson to a new member who was not in it", async () => {
    const id = await addLesson({ groupId }, { startsInHours: -2, status: "completed" });
    await database.db.insert(groupMemberTable).values({ groupId, studentId: leoId });

    expect(await lessons.open(toScope(leo), id)).toBeNull();
  });

  it("lets an archived student only read and closes everything to a disconnected one", async () => {
    const id = await addLesson({ studentId: miaId });

    await updateMia({ archivedAt: new Date() });
    expect(await lessons.open(toScope(mia), id)).toMatchObject({ access: "readOnly" });

    await updateMia({ disconnectedAt: new Date() });
    expect(await lessons.open(toScope(mia), id)).toBeNull();
  });

  it("leaves a removed member only the history of the group's lessons, not of their own", async () => {
    const groupLesson = await addLesson({ groupId }, { startsInHours: -2, status: "completed" });
    const ownLesson = await addLesson({ studentId: miaId });
    await updateMia({ archivedAt: new Date() });
    await database.db.delete(groupMemberTable);

    expect(await lessons.open(toScope(mia), groupLesson)).toMatchObject({ access: "history" });
    expect(await lessons.open(toScope(mia), ownLesson)).toMatchObject({ access: "readOnly" });
  });

  it("finds the nearest scheduled lesson of each student, or the one that is going on", async () => {
    await addLesson({ studentId: miaId }, { startsInHours: -3 });
    await addLesson({ studentId: miaId }, { startsInHours: 1, status: "cancelled" });
    await addLesson({ studentId: miaId }, { startsInHours: 5 });
    const nearest = await addLesson({ groupId }, { startsInHours: 2 });
    await addLesson({ studentId: leoId }, { startsInHours: 3 });
    const running = await addLesson({ studentId: leoId }, { startsInHours: -0.5 });

    const next = await lessons.listNext([miaId, leoId]);

    expect(next.get(miaId)?.id).toBe(nearest);
    expect(next.get(leoId)?.id).toBe(running);
    expect(await lessons.listNext([])).toEqual(new Map());
  });
});
