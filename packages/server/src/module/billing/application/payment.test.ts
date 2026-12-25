import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { PaymentErrorCode } from "@workspace/contract/billing/payment.error-code";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { StudentErrorCode } from "@workspace/contract/student/student.error-code";
import { userTable } from "@workspace/database/schema/auth.schema";
import { chargeTable, paymentTable } from "@workspace/database/schema/billing.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ChangePaymentUseCase } from "#src/module/billing/application/change-payment.use-case";
import { GetAccountUseCase } from "#src/module/billing/application/get-account.use-case";
import { GetBalancesUseCase } from "#src/module/billing/application/get-balances.use-case";
import { ListLessonPaymentsUseCase } from "#src/module/billing/application/list-lesson-payments.use-case";
import { ListPaymentChangesUseCase } from "#src/module/billing/application/list-payment-changes.use-case";
import { RecordPaymentUseCase } from "#src/module/billing/application/record-payment.use-case";
import { AccountDrizzleRepository } from "#src/module/billing/infrastructure/account.drizzle.repository";
import {
  createPaymentTransaction,
  PaymentDrizzleRepository,
} from "#src/module/billing/infrastructure/payment.drizzle.repository";
import { GroupDetailsQuery } from "#src/module/group/application/group-details.query";
import { GroupDetailsDrizzleRepository } from "#src/module/group/infrastructure/group-details.drizzle.repository";
import { LessonAccessQuery } from "#src/module/lesson/application/lesson-access.query";
import { LessonAccessDrizzleRepository } from "#src/module/lesson/infrastructure/lesson-access.drizzle.repository";
import { StudentRelationQuery } from "#src/module/student/application/student-relation.query";
import { StudentRelationDrizzleRepository } from "#src/module/student/infrastructure/student-relation.drizzle.repository";

const toActor = (id: string, role: ActorType["role"]): ActorType => ({
  userId: id,
  email: `${id}@example.com`,
  name: id,
  role,
});
const tutor = toActor("tutor-1", UserRole.Tutor);
const otherTutor = toActor("tutor-2", UserRole.Tutor);
const mia = toActor("mia", UserRole.Student);
const leo = toActor("leo", UserRole.Student);
const admin = toActor("admin-1", UserRole.Admin);
const people = [tutor, otherTutor, mia, leo, admin];
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });

const MIA_ID = "00000000-0000-4000-8000-000000000101";
const LEO_ID = "00000000-0000-4000-8000-000000000102";
const GROUP_ID = "00000000-0000-4000-8000-000000000201";
const MISSING_ID = "00000000-0000-4000-8000-000000000999";
const cash = { amount: 30_00, paidOn: "2026-03-05", method: "cash" as const, comment: null };

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let recordPayment: RecordPaymentUseCase;
let changePayment: ChangePaymentUseCase;
let getAccount: GetAccountUseCase;
let getBalances: GetBalancesUseCase;
let listChanges: ListPaymentChangesUseCase;
let accounts: AccountDrizzleRepository;
let listLessonPayments: ListLessonPaymentsUseCase;

beforeAll(async () => {
  database = await createTestDatabase();
  const { db } = database;
  await db.insert(userTable).values(people.map(({ userId, ...user }) => ({ id: userId, ...user })));

  const students = new StudentRelationQuery(new StudentRelationDrizzleRepository(db));
  const payments = new PaymentDrizzleRepository(db);
  accounts = new AccountDrizzleRepository(db);
  const transaction = createPaymentTransaction(
    db,
    (tx) => new StudentRelationQuery(new StudentRelationDrizzleRepository(tx)),
  );
  recordPayment = new RecordPaymentUseCase(transaction);
  changePayment = new ChangePaymentUseCase(transaction);
  getAccount = new GetAccountUseCase(accounts, payments, students);
  getBalances = new GetBalancesUseCase(accounts);
  const groups = new GroupDetailsQuery(new GroupDetailsDrizzleRepository(db), () => students);
  const lessons = new LessonAccessQuery(new LessonAccessDrizzleRepository(db), () => ({ students, groups }));
  listLessonPayments = new ListLessonPaymentsUseCase(accounts, students, lessons);
  listChanges = new ListPaymentChangesUseCase(payments, students);
});

beforeEach(async () => {
  await database.db.delete(chargeTable);
  await database.db.delete(lessonTable);
  await database.db.delete(groupTable);
  await database.db.delete(studentTable);
  await database.db.insert(studentTable).values([
    { id: MIA_ID, tutorId: tutor.userId, userId: mia.userId, name: "Mia", currency: "EUR" },
    { id: LEO_ID, tutorId: tutor.userId, userId: leo.userId, name: "Leo", currency: "GBP" },
  ]);
});

afterAll(async () => {
  await database.drop();
});

async function charge(studentId: string, amount: number, day: number): Promise<void> {
  await database.db.insert(chargeTable).values({
    id: crypto.randomUUID(),
    studentId,
    kind: "manual",
    amount,
    currency: studentId === MIA_ID ? "EUR" : "GBP",
    chargedAt: new Date(Date.UTC(2026, 2, day)),
  });
}

const readAccount = (scope = toScope(tutor)) => getAccount.execute(scope, { id: MIA_ID });

describe("recording a payment", () => {
  it("covers the oldest charge first and leaves the rest as a debt", async () => {
    await charge(MIA_ID, 25_00, 2);
    await charge(MIA_ID, 25_00, 1);

    const payment = await recordPayment.execute(toScope(tutor), { studentId: MIA_ID, ...cash });

    const account = await readAccount();
    expect(account.balance).toBe(-20_00);
    expect(account.payments).toEqual([payment]);
    expect(account.charges.map(({ chargedAt, covered, state }) => [chargedAt.getUTCDate(), covered, state])).toEqual([
      [2, 5_00, "partly_paid"],
      [1, 25_00, "paid"],
    ]);
  });

  it("uses the currency of the student", async () => {
    const payment = await recordPayment.execute(toScope(tutor), { studentId: LEO_ID, ...cash });

    expect(payment.currency).toBe("GBP");
  });

  it("is refused for a student of another tutor, for the student and for a missing card alike", async () => {
    const attempts = [
      () => recordPayment.execute(toScope(otherTutor), { studentId: MIA_ID, ...cash }),
      () => recordPayment.execute(toScope(mia), { studentId: MIA_ID, ...cash }),
      () => recordPayment.execute(toScope(tutor), { studentId: MISSING_ID, ...cash }),
    ];

    for (const attempt of attempts) {
      await expect(attempt()).rejects.toMatchObject({ code: StudentErrorCode.NotFound });
    }
    expect(await database.db.$count(paymentTable)).toBe(0);
  });
});

describe("changing a payment", () => {
  it("recalculates the balance and keeps what was there before", async () => {
    const { id } = await recordPayment.execute(toScope(tutor), { studentId: MIA_ID, ...cash });
    const corrected = { ...cash, amount: 40_00, comment: "For March" };

    await changePayment.update(toScope(tutor), { id, ...corrected });
    await changePayment.delete(toScope(admin, tutor), { id });

    expect(await readAccount()).toMatchObject({ balance: 0, payments: [] });
    expect(await listChanges.execute(toScope(tutor), { id: MIA_ID })).toMatchObject([
      { before: corrected, after: null, isByAdmin: true },
      { before: cash, after: corrected, isByAdmin: false },
    ]);
  });

  it("adds nothing to the history when nothing changed", async () => {
    const { id } = await recordPayment.execute(toScope(tutor), { studentId: MIA_ID, ...cash });

    await changePayment.update(toScope(tutor), { id, ...cash });

    expect(await listChanges.execute(toScope(tutor), { id: MIA_ID })).toEqual([]);
  });

  it("deletes a payment once when asked several times at the same moment", async () => {
    const { id } = await recordPayment.execute(toScope(tutor), { studentId: MIA_ID, ...cash });

    const results = await Promise.allSettled(
      Array.from({ length: 4 }, () => changePayment.delete(toScope(tutor), { id })),
    );

    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    expect(await listChanges.execute(toScope(tutor), { id: MIA_ID })).toHaveLength(1);
  });

  it("is refused for another tutor, for the student and for a missing payment alike", async () => {
    const { id } = await recordPayment.execute(toScope(tutor), { studentId: MIA_ID, ...cash });
    const attempts = [
      () => changePayment.update(toScope(otherTutor), { id, ...cash, amount: 1 }),
      () => changePayment.delete(toScope(otherTutor), { id }),
      () => changePayment.update(toScope(mia), { id, ...cash, amount: 1 }),
      () => changePayment.delete(toScope(mia), { id }),
      () => changePayment.delete(toScope(tutor), { id: MISSING_ID }),
    ];

    for (const attempt of attempts) {
      await expect(attempt()).rejects.toMatchObject({ code: PaymentErrorCode.NotFound });
    }
    expect((await readAccount()).balance).toBe(cash.amount);
  });
});

describe("opening an account", () => {
  it("shows a student their own account only", async () => {
    await recordPayment.execute(toScope(tutor), { studentId: MIA_ID, ...cash });

    expect((await readAccount(toScope(mia))).balance).toBe(cash.amount);
    for (const stranger of [leo, otherTutor, admin]) {
      await expect(readAccount(toScope(stranger))).rejects.toMatchObject({ code: StudentErrorCode.NotFound });
    }
  });

  it("stays open to an archived student and closes to a disconnected one", async () => {
    await database.db.update(studentTable).set({ archivedAt: new Date() });
    expect((await readAccount(toScope(mia))).balance).toBe(0);

    await database.db.update(studentTable).set({ disconnectedAt: new Date() });
    await expect(readAccount(toScope(mia))).rejects.toMatchObject({ code: StudentErrorCode.NotFound });
    expect((await readAccount()).balance).toBe(0);
  });

  it("shows the change history to the tutor only", async () => {
    for (const stranger of [mia, otherTutor]) {
      await expect(listChanges.execute(toScope(stranger), { id: MIA_ID })).rejects.toMatchObject({
        code: StudentErrorCode.NotFound,
      });
    }
  });
});

it("counts the balance of each student separately and ignores deleted payments", async () => {
  await charge(MIA_ID, 25_00, 1);
  const { id } = await recordPayment.execute(toScope(tutor), { studentId: MIA_ID, ...cash });
  await changePayment.delete(toScope(tutor), { id });
  await recordPayment.execute(toScope(tutor), { studentId: LEO_ID, ...cash });

  expect(await getBalances.execute([MIA_ID, LEO_ID])).toEqual(
    new Map([
      [MIA_ID, -25_00],
      [LEO_ID, cash.amount],
    ]),
  );
});

it("knows whether a student has any charge or payment, a deleted one included", async () => {
  expect(await accounts.hasRecords(MIA_ID)).toBe(false);

  await charge(MIA_ID, 25_00, 1);
  const { id } = await recordPayment.execute(toScope(tutor), { studentId: LEO_ID, ...cash });
  await changePayment.delete(toScope(tutor), { id });

  expect(await accounts.hasRecords(MIA_ID)).toBe(true);
  expect(await accounts.hasRecords(LEO_ID)).toBe(true);
});

describe("payment of a lesson", () => {
  const LESSON_ID = "00000000-0000-4000-8000-000000000301";

  beforeEach(async () => {
    const { db } = database;
    const endsAt = new Date("2026-03-02T11:00:00Z");
    await db
      .insert(groupTable)
      .values({ id: GROUP_ID, tutorId: tutor.userId, name: "A2", lessonPrice: 25_00, currency: "EUR" });
    await db.insert(groupMemberTable).values([MIA_ID, LEO_ID].map((studentId) => ({ groupId: GROUP_ID, studentId })));
    await db.insert(lessonTable).values({
      id: LESSON_ID,
      tutorId: tutor.userId,
      groupId: GROUP_ID,
      startsAt: new Date("2026-03-02T10:00:00Z"),
      endsAt,
      format: "in_person",
      status: "completed",
    });
    const shares = [
      { lessonId: LESSON_ID, studentId: MIA_ID, currency: "EUR" },
      { lessonId: LESSON_ID, studentId: LEO_ID, currency: "GBP" },
    ];
    await db.insert(lessonParticipantTable).values(shares.map((share) => ({ ...share, price: 25_00 })));
    await db.insert(chargeTable).values(
      shares.map((share) => ({
        ...share,
        id: crypto.randomUUID(),
        kind: "lesson" as const,
        amount: 25_00,
        chargedAt: endsAt,
      })),
    );
  });

  const readStates = async (scope: ScopeType) =>
    (await listLessonPayments.execute(scope, { id: LESSON_ID })).map(({ studentName, covered, state }) => [
      studentName,
      covered,
      state,
    ]);

  it("shows the tutor every participant and a student only themselves", async () => {
    await charge(MIA_ID, 10_00, 1);
    await recordPayment.execute(toScope(tutor), { studentId: MIA_ID, ...cash });

    expect(await readStates(toScope(tutor))).toEqual([
      ["Leo", 0, "unpaid"],
      ["Mia", 20_00, "partly_paid"],
    ]);
    expect(await readStates(toScope(admin, tutor))).toHaveLength(2);
    expect(await readStates(toScope(mia))).toEqual([["Mia", 20_00, "partly_paid"]]);
  });

  it("is closed for another tutor", async () => {
    await expect(readStates(toScope(otherTutor))).rejects.toMatchObject({ code: PaymentErrorCode.LessonNotFound });
  });
});
