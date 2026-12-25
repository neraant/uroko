import { createRouterClient } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { BillingErrorCode } from "@workspace/contract/billing/billing.error-code";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { TransactionType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createBillingModule } from "#src/module/billing/billing.api";
import { createGroupModule } from "#src/module/group/group.api";
import { createLessonModule } from "#src/module/lesson/lesson.api";
import { createStudentModule } from "#src/module/student/student.api";
import { createTransactionalEventBus } from "#src/shared/event/event.bus";
import { createLogger } from "#src/shared/log/app.logger";

const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const otherTutor: ActorType = { userId: "tutor-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const student: ActorType = { userId: "student-1", email: "mia@example.com", name: "Mia", role: UserRole.Student };
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });

const MIA_ID = "00000000-0000-4000-8000-000000000101";
const LESSON_ID = "00000000-0000-4000-8000-000000000301";
const MISSING_ID = "00000000-0000-4000-8000-000000000999";
const endsAt = new Date("2026-03-02T11:00:00Z");
const textbook = { studentId: MIA_ID, description: "Textbook", amount: 18_50, discount: 0 };

describe("charges", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let bus: ReturnType<typeof createTransactionalEventBus<TransactionType>>;
  let billing: ReturnType<typeof createBillingModule>;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    bus = createTransactionalEventBus<TransactionType>();
    const studentModule = createStudentModule({ db });
    const group = createGroupModule({ db, modules: () => ({ student: studentModule }) });
    const lesson = createLessonModule({
      db,
      publish: bus.publish,
      modules: () => ({ student: studentModule, group }),
    });
    billing = createBillingModule({ db, modules: () => ({ student: studentModule, lesson }) });
    bus.subscribe(billing.events);

    await db
      .insert(userTable)
      .values([tutor, otherTutor, student].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    await db
      .insert(studentTable)
      .values({ id: MIA_ID, tutorId: tutor.userId, userId: student.userId, name: "Mia", currency: "GEL" });
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(chargeTable);
    await db.delete(lessonTable);
    await db.insert(lessonTable).values({
      id: LESSON_ID,
      tutorId: tutor.userId,
      studentId: MIA_ID,
      startsAt: new Date("2026-03-02T10:00:00Z"),
      endsAt,
      format: "in_person",
    });
    await db
      .insert(lessonParticipantTable)
      .values({ lessonId: LESSON_ID, studentId: MIA_ID, price: 40_00, currency: "GEL" });
  });

  afterAll(async () => {
    await database.drop();
  });

  const as = (scope: ScopeType) =>
    createRouterClient(billing.router, {
      context: {
        headers: new Headers(),
        logger: createLogger("silent"),
        openScope: () => Promise.resolve(scope),
      },
    }).charge;
  const listCharges = () => as(toScope(tutor)).list({ studentId: MIA_ID });

  async function changeLesson(
    status: "completed" | "cancelled",
    event: "lesson.completed" | "lesson.cancelled" | "lesson.corrected",
    isCharged = true,
  ): Promise<void> {
    await database.db.transaction(async (tx) => {
      await tx.update(lessonTable).set({ status }).where(eq(lessonTable.id, LESSON_ID));
      await tx.update(lessonParticipantTable).set({ isCharged }).where(eq(lessonParticipantTable.lessonId, LESSON_ID));
      await bus.publish(tx, { type: event, actorId: null, lessonId: LESSON_ID });
    });
  }

  async function completeLesson(): Promise<string> {
    await changeLesson("completed", "lesson.completed");
    const [charge] = await listCharges();
    return charge?.id ?? "";
  }

  it("adds a manual charge in the student's currency, corrects it and deletes it", async () => {
    const charges = as(toScope(tutor));

    const created = await charges.create(textbook);
    expect(created).toMatchObject({ kind: "manual", description: "Textbook", amount: 18_50, currency: "GEL" });

    const corrected = await charges.update({ id: created.id, description: "Workbook", amount: 20_00, discount: 5_00 });
    expect(await listCharges()).toEqual([corrected]);
    expect(corrected).toEqual({ ...created, description: "Workbook", amount: 20_00, discount: 5_00 });

    await charges.delete({ id: created.id });
    expect(await listCharges()).toEqual([]);
  });

  it("refuses a discount larger than the amount", async () => {
    const charges = as(toScope(tutor));
    const { id } = await charges.create(textbook);
    const tooLarge = { data: { code: BillingErrorCode.DiscountTooLarge } };

    await expect(charges.create({ ...textbook, discount: 18_51 })).rejects.toMatchObject(tooLarge);
    await expect(charges.update({ id, description: "Textbook", amount: 10_00, discount: 10_01 })).rejects.toMatchObject(
      tooLarge,
    );
    expect(await listCharges()).toHaveLength(1);
  });

  it("answers another tutor as if the student and the charges did not exist", async () => {
    const lessonCharge = await completeLesson();
    const { id } = await as(toScope(tutor)).create(textbook);
    const before = await listCharges();
    const stranger = as(toScope(otherTutor));
    const fields = { description: "Stolen", amount: 1, discount: 0 };

    const noStudent = { data: { code: BillingErrorCode.StudentNotFound } };
    await expect(stranger.list({ studentId: MIA_ID })).rejects.toMatchObject(noStudent);
    await expect(stranger.create(textbook)).rejects.toMatchObject(noStudent);
    const noCharge = { data: { code: BillingErrorCode.ChargeNotFound } };
    for (const chargeId of [id, MISSING_ID]) {
      await expect(stranger.update({ id: chargeId, ...fields })).rejects.toMatchObject(noCharge);
      await expect(stranger.delete({ id: chargeId })).rejects.toMatchObject(noCharge);
    }
    await expect(stranger.setLessonDiscount({ id: lessonCharge, discount: 1 })).rejects.toMatchObject(noCharge);
    expect(await listCharges()).toEqual(before);
  });

  it("does not let a student change their own charges", async () => {
    const { id } = await as(toScope(tutor)).create(textbook);
    const own = as(toScope(student));

    await expect(own.create(textbook)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(own.delete({ id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await listCharges()).toHaveLength(1);
  });

  it("charges a completed lesson and follows its corrections", async () => {
    await completeLesson();
    expect(await listCharges()).toMatchObject([
      { kind: "lesson", lessonId: LESSON_ID, amount: 40_00, currency: "GEL", chargedAt: endsAt },
    ]);

    await changeLesson("completed", "lesson.corrected", false);
    expect(await listCharges()).toEqual([]);

    await changeLesson("cancelled", "lesson.cancelled", true);
    expect(await listCharges()).toMatchObject([{ lessonId: LESSON_ID, amount: 40_00 }]);
  });

  it("charges nothing when the change of the lesson is rolled back", async () => {
    const rolledBack = database.db.transaction(async (tx) => {
      await tx.update(lessonTable).set({ status: "completed" }).where(eq(lessonTable.id, LESSON_ID));
      await bus.publish(tx, { type: "lesson.completed", actorId: null, lessonId: LESSON_ID });
      throw new Error("rolled back");
    });

    await expect(rolledBack).rejects.toThrow("rolled back");
    expect(await listCharges()).toEqual([]);
  });

  it("keeps the discount of a lesson after the lesson is cancelled and completed again", async () => {
    const id = await completeLesson();
    await as(toScope(tutor)).setLessonDiscount({ id, discount: 15_00 });
    expect(await listCharges()).toMatchObject([{ id, amount: 40_00, discount: 15_00 }]);

    await changeLesson("cancelled", "lesson.cancelled", false);
    expect(await listCharges()).toEqual([]);
    await completeLesson();
    expect(await listCharges()).toMatchObject([{ amount: 40_00, discount: 15_00 }]);
  });

  it("refuses a lesson discount larger than the price", async () => {
    const id = await completeLesson();

    await expect(as(toScope(tutor)).setLessonDiscount({ id, discount: 40_01 })).rejects.toMatchObject({
      data: { code: BillingErrorCode.DiscountTooLarge },
    });
    expect(await listCharges()).toMatchObject([{ discount: 0 }]);
  });

  it("does not edit or delete a lesson charge as a manual one", async () => {
    const id = await completeLesson();
    const charges = as(toScope(tutor));
    const noCharge = { data: { code: BillingErrorCode.ChargeNotFound } };

    await expect(charges.update({ id, description: "Free", amount: 1, discount: 0 })).rejects.toMatchObject(noCharge);
    await expect(charges.delete({ id })).rejects.toMatchObject(noCharge);
    expect(await listCharges()).toMatchObject([{ id, amount: 40_00 }]);
  });
});
