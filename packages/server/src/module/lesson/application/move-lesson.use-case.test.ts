import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { LessonFormat } from "@workspace/contract/lesson/lesson.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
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
const at = (time: string) => new Date(`2027-03-10T${time}:00Z`);

describe("moving a lesson", () => {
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
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(lessonTable);
    await db.delete(studentTable);
    await db.insert(studentTable).values({
      id: MIA_ID,
      tutorId: tutor.userId,
      userId: mia.userId,
      name: "Mia Novak",
      currency: "EUR",
    });
  });

  afterAll(async () => {
    await database.drop();
  });

  const create = async () => {
    const { id } = await app.lessonsAs(tutor).create({
      studentId: MIA_ID,
      groupId: null,
      startsAt: at("10:00"),
      durationMinutes: 60,
      price: 20_00,
      format: LessonFormat.InPerson,
    });
    return id;
  };

  it("changes the time of a scheduled lesson for the tutor and for an admin in that workspace", async () => {
    const id = await create();

    await app.lessonsAs(tutor).move({ id, startsAt: at("14:00"), durationMinutes: 90 });
    expect(await app.lessonsAs(tutor).get({ id })).toMatchObject({
      startsAt: at("14:00"),
      endsAt: at("15:30"),
    });

    await app.lessonsAs(admin, tutor).move({ id, startsAt: at("16:00"), durationMinutes: 45 });
    expect(await app.lessonsAs(mia).get({ id })).toMatchObject({
      startsAt: at("16:00"),
      endsAt: at("16:45"),
    });
  });

  it("refuses a student, another tutor, a cancelled lesson and a missing lesson", async () => {
    const id = await create();
    const move = { id, startsAt: at("14:00"), durationMinutes: 60 };

    await expect(app.lessonsAs(mia).move(move)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(app.lessonsAs(otherTutor).move(move)).rejects.toMatchObject({
      code: "NOT_FOUND",
      data: { code: LessonErrorCode.NotFound },
    });

    await database.db.update(lessonTable).set({ status: "cancelled" }).where(eq(lessonTable.id, id));
    await expect(app.lessonsAs(tutor).move(move)).rejects.toMatchObject({
      data: { code: LessonErrorCode.NotScheduled },
    });

    await expect(app.lessonsAs(tutor).move({ ...move, id: randomUUID() })).rejects.toMatchObject({
      code: "NOT_FOUND",
      data: { code: LessonErrorCode.NotFound },
    });
    expect(await app.lessonsAs(tutor).get({ id })).toMatchObject({ startsAt: at("10:00"), endsAt: at("11:00") });
  });
});
