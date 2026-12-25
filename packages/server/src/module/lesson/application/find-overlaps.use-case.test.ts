import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { LessonFormat, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { busySlotTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { FindOverlapsUseCase } from "#src/module/lesson/application/find-overlaps.use-case";
import { createLesson, type LessonType } from "#src/module/lesson/domain/lesson.entity";
import { LessonDrizzleRepository } from "#src/module/lesson/infrastructure/lesson.drizzle.repository";

const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const otherTutor: ActorType = { userId: "tutor-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const scope = { actor: tutor, workspace: tutor };
const at = (time: string) => new Date(`2027-03-01T${time}:00Z`);

describe("FindOverlapsUseCase", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let lessons: LessonDrizzleRepository;
  let useCase: FindOverlapsUseCase;

  beforeAll(async () => {
    database = await createTestDatabase();
    await database.db
      .insert(userTable)
      .values([tutor, otherTutor].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    lessons = new LessonDrizzleRepository(database.db);
    useCase = new FindOverlapsUseCase(lessons);
  });

  beforeEach(async () => {
    await database.db.delete(lessonTable);
    await database.db.delete(busySlotTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  async function saveLesson(tutorId: string, start: string, changes: Partial<LessonType> = {}): Promise<string> {
    const studentId = randomUUID();
    await database.db.insert(studentTable).values({ id: studentId, tutorId, name: "Mia", currency: "EUR" });
    const lesson = createLesson({
      id: randomUUID(),
      tutorId,
      audience: { studentId, groupId: null },
      startsAt: at(start),
      durationMinutes: 60,
      format: LessonFormat.Uroko,
      basePrice: { price: 25_00, currency: "EUR" },
    });
    await lessons.insert({ ...lesson, ...changes });
    return lesson.id;
  }

  const findIds = async (start: string, durationMinutes = 60) =>
    (await useCase.execute(scope, { startsAt: at(start), durationMinutes })).map(({ id }) => id);

  it("finds lessons and busy time that cross the chosen time, in order", async () => {
    const lessonId = await saveLesson(tutor.userId, "10:30");
    const busyId = randomUUID();
    await database.db
      .insert(busySlotTable)
      .values({ id: busyId, tutorId: tutor.userId, startsAt: at("09:00"), endsAt: at("10:15"), title: "Dentist" });

    expect(await findIds("10:00")).toEqual([busyId, lessonId]);
    expect(await findIds("10:40", 10)).toEqual([lessonId]);
  });

  it("does not count lessons that only touch the chosen time", async () => {
    await saveLesson(tutor.userId, "09:00");
    await saveLesson(tutor.userId, "11:00");

    expect(await findIds("10:00")).toEqual([]);
  });

  it("ignores cancelled lessons and the schedule of another tutor", async () => {
    await saveLesson(tutor.userId, "10:00", { status: LessonStatus.Cancelled });
    await saveLesson(otherTutor.userId, "10:00");
    await database.db
      .insert(busySlotTable)
      .values({ id: randomUUID(), tutorId: otherTutor.userId, startsAt: at("10:00"), endsAt: at("11:00") });

    expect(await findIds("10:00")).toEqual([]);
  });
});
