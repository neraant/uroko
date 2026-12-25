import { UserRole } from "@workspace/contract/auth/auth.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { RecalculateLessonChargesUseCase } from "#src/module/billing/application/recalculate-lesson-charges.use-case";
import type { BillableLessonType } from "#src/module/billing/domain/charge.entity";
import { ChargeDrizzleRepository } from "#src/module/billing/infrastructure/charge.drizzle.repository";

const TUTOR_ID = "tutor-1";
const LESSON_ID = "00000000-0000-4000-8000-000000000301";
const MIA_ID = "00000000-0000-4000-8000-000000000101";
const LEO_ID = "00000000-0000-4000-8000-000000000102";
const startsAt = new Date("2026-03-02T10:00:00Z");
const endsAt = new Date("2026-03-02T11:00:00Z");

const mia = { studentId: MIA_ID, price: 25_00, discount: 0, currency: "EUR" as const, isCharged: true };
const leo = { studentId: LEO_ID, price: 20_00, discount: 5_00, currency: "EUR" as const, isCharged: true };
const completed: BillableLessonType = { id: LESSON_ID, status: "completed", endsAt, participants: [mia, leo] };

describe("RecalculateLessonChargesUseCase", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let charges: ChargeDrizzleRepository;
  let useCase: RecalculateLessonChargesUseCase;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db.insert(userTable).values({
      id: TUTOR_ID,
      email: "tutor@example.com",
      name: "Tutor",
      role: UserRole.Tutor,
    });
    await db.insert(studentTable).values([
      { id: MIA_ID, tutorId: TUTOR_ID, name: "Mia", currency: "EUR" },
      { id: LEO_ID, tutorId: TUTOR_ID, name: "Leo", currency: "EUR" },
    ]);
    charges = new ChargeDrizzleRepository(db);
    useCase = new RecalculateLessonChargesUseCase(charges);
  });

  beforeEach(async () => {
    await useCase.execute({ ...completed, participants: [] });
    await database.db.delete(lessonTable);
    await database.db
      .insert(lessonTable)
      .values({ id: LESSON_ID, tutorId: TUTOR_ID, studentId: MIA_ID, startsAt, endsAt, format: "in_person" });
    await database.db
      .insert(lessonParticipantTable)
      .values([mia, leo].map((participant) => ({ ...participant, lessonId: LESSON_ID })));
  });

  afterAll(async () => {
    await database.drop();
  });

  async function readCharges() {
    const rows = [...(await charges.listByStudent(MIA_ID)), ...(await charges.listByStudent(LEO_ID))];
    return Object.fromEntries(rows.map(({ studentId, ...charge }) => [studentId, charge]));
  }

  it("charges every participant their own price and discount at the end time of the lesson", async () => {
    await useCase.execute(completed);

    expect(await readCharges()).toMatchObject({
      [MIA_ID]: { amount: 25_00, discount: 0, currency: "EUR", chargedAt: endsAt },
      [LEO_ID]: { amount: 20_00, discount: 5_00, currency: "EUR", chargedAt: endsAt },
    });
  });

  it("updates the charge in place when the price or discount is corrected", async () => {
    await useCase.execute(completed);
    const before = await readCharges();

    await useCase.execute({ ...completed, participants: [{ ...mia, price: 30_00, discount: 10_00 }, leo] });

    expect(await readCharges()).toEqual({
      [MIA_ID]: { ...before[MIA_ID], amount: 30_00, discount: 10_00 },
      [LEO_ID]: before[LEO_ID],
    });
  });

  it("removes the charge of a participant who no longer pays and keeps the others", async () => {
    await useCase.execute(completed);

    await useCase.execute({ ...completed, participants: [mia, { ...leo, isCharged: false }] });

    expect(Object.keys(await readCharges())).toEqual([MIA_ID]);
  });

  it("charges a cancelled lesson only to those marked as charged", async () => {
    await useCase.execute({ ...completed, status: "cancelled", participants: [mia, { ...leo, isCharged: false }] });

    expect(Object.keys(await readCharges())).toEqual([MIA_ID]);
  });

  it("removes all charges when a completed lesson becomes scheduled again", async () => {
    await useCase.execute(completed);

    await useCase.execute({ ...completed, status: "scheduled" });

    expect(await readCharges()).toEqual({});
  });

  it("creates one charge per student when recalculated in parallel", async () => {
    await Promise.all(Array.from({ length: 5 }, () => useCase.execute(completed)));

    expect(await charges.listByStudent(MIA_ID)).toHaveLength(1);
    expect(await charges.listByStudent(LEO_ID)).toHaveLength(1);
  });
});
