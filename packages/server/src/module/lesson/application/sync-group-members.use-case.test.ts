import { randomUUID } from "node:crypto";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { LessonFormat, type LessonFormatType, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import type { TransactionType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createGroupModule } from "#src/module/group/group.api";
import { SyncGroupMembersUseCase } from "#src/module/lesson/application/sync-group-members.use-case";
import { createLesson, type LessonMemberType, type LessonType } from "#src/module/lesson/domain/lesson.entity";
import { LessonDrizzleRepository } from "#src/module/lesson/infrastructure/lesson.drizzle.repository";
import { createLessonModule } from "#src/module/lesson/lesson.api";
import { createStudentModule } from "#src/module/student/student.api";
import { createTransactionalEventBus } from "#src/shared/event/event.bus";

const TUTOR_ID = "tutor-1";
const GROUP_ID = randomUUID();
const STUDENT_IDS = Array.from({ length: 10 }, () => randomUUID());
const [ANNA, BORIS, NEWCOMER] = STUDENT_IDS as [string, string, string];
const HOUR_MS = 3_600_000;
const PAST = -48;
const FUTURE = 48;

const members = (...studentIds: string[]): LessonMemberType[] =>
  studentIds.map((studentId) => ({ studentId, personalPrice: null }));

describe("SyncGroupMembersUseCase", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let lessons: LessonDrizzleRepository;
  let useCase: SyncGroupMembersUseCase;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db
      .insert(userTable)
      .values({ id: TUTOR_ID, email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor });
    await db
      .insert(studentTable)
      .values(STUDENT_IDS.map((id) => ({ id, tutorId: TUTOR_ID, name: "Student", currency: "EUR" })));
    await db
      .insert(groupTable)
      .values({ id: GROUP_ID, tutorId: TUTOR_ID, name: "English A2", lessonPrice: 15_00, currency: "EUR" });
    lessons = new LessonDrizzleRepository(db);
    useCase = new SyncGroupMembersUseCase(lessons);
  });

  beforeEach(async () => {
    await database.db.delete(lessonTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  async function saveLesson(
    hoursFromNow: number,
    groupMembers: LessonMemberType[],
    { format = LessonFormat.InPerson, ...changes }: Partial<LessonType> & { format?: LessonFormatType } = {},
  ): Promise<void> {
    const lesson = createLesson({
      id: randomUUID(),
      tutorId: TUTOR_ID,
      audience: { studentId: null, groupId: GROUP_ID, members: groupMembers },
      startsAt: new Date(Date.now() + hoursFromNow * HOUR_MS),
      durationMinutes: 60,
      format,
      basePrice: { price: 15_00, currency: "EUR" },
    });
    await lessons.insert({ ...lesson, ...changes });
  }

  async function readParticipants(): Promise<string[][]> {
    const all = await lessons.listUpcomingOfGroupForUpdate({ groupId: GROUP_ID, after: new Date(0) });
    return all
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
      .map(({ participants }) =>
        participants.map(({ studentId, price, currency }) => `${studentId} ${price} ${currency}`).sort(),
      );
  }

  it("fixes the group price in a lesson, or the personal price of a member", async () => {
    await saveLesson(FUTURE, [
      { studentId: ANNA, personalPrice: null },
      { studentId: BORIS, personalPrice: { price: 0, currency: "USD" } },
    ]);

    expect(await readParticipants()).toEqual([[`${ANNA} 1500 EUR`, `${BORIS} 0 USD`].sort()]);
  });

  it("adds a new member to upcoming lessons only, with the price of the member", async () => {
    await saveLesson(PAST, members(ANNA));
    await saveLesson(FUTURE, members(ANNA));

    await useCase.addMember(GROUP_ID, { studentId: NEWCOMER, price: 12_00, currency: "EUR" });

    expect(await readParticipants()).toEqual([
      [`${ANNA} 1500 EUR`],
      [`${ANNA} 1500 EUR`, `${NEWCOMER} 1200 EUR`].sort(),
    ]);
  });

  it("removes a member from upcoming lessons and keeps the past ones", async () => {
    await saveLesson(PAST, members(ANNA, BORIS));
    await saveLesson(FUTURE, members(ANNA, BORIS));

    const bus = createTransactionalEventBus<TransactionType>();
    const student = createStudentModule({ db: database.db });
    const group = createGroupModule({ db: database.db, modules: () => ({ student }) });
    bus.subscribe(createLessonModule({ db: database.db, modules: () => ({ student, group }) }).events);
    await database.db.transaction((tx) =>
      bus.publish(tx, { type: "group.memberRemoved", actorId: TUTOR_ID, groupId: GROUP_ID, studentId: BORIS }),
    );

    expect(await readParticipants()).toEqual([[`${ANNA} 1500 EUR`, `${BORIS} 1500 EUR`].sort(), [`${ANNA} 1500 EUR`]]);
  });

  it("does not add a tenth student to a call in Uroko, but does to a lesson in person", async () => {
    const [last, ...nine] = STUDENT_IDS as [string, ...string[]];
    const newMember = { studentId: last, price: 15_00, currency: "EUR" as const };
    await saveLesson(FUTURE, members(...nine));
    await useCase.addMember(GROUP_ID, newMember);
    expect((await readParticipants())[0]).toHaveLength(10);

    await saveLesson(FUTURE + 1, members(...nine), { format: LessonFormat.Uroko });
    await expect(useCase.addMember(GROUP_ID, newMember)).rejects.toMatchObject({
      code: LessonErrorCode.GroupTooLarge,
    });
  });

  it("does not touch cancelled lessons", async () => {
    await saveLesson(FUTURE, members(ANNA), { status: LessonStatus.Cancelled });

    await useCase.addMember(GROUP_ID, { studentId: NEWCOMER, price: 15_00, currency: "EUR" });

    expect(await database.db.$count(lessonParticipantTable)).toBe(1);
  });
});
