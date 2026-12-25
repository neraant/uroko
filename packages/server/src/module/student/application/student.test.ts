import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { StudentErrorCode } from "@workspace/contract/student/student.error-code";
import {
  type CreateStudentInputType,
  type ListStudentsInputType,
  listStudentsInputSchema,
} from "@workspace/contract/student/student.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { tutorSettingsTable } from "@workspace/database/schema/profile.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createGroupModule } from "#src/module/group/group.api";
import { createLessonModule } from "#src/module/lesson/lesson.api";
import { createProfileModule } from "#src/module/profile/profile.api";
import { GetBalancesUseCase } from "#src/module/billing/application/get-balances.use-case";
import { RecordPaymentUseCase } from "#src/module/billing/application/record-payment.use-case";
import type { BillingApiType } from "#src/module/billing/billing.api";
import { AccountDrizzleRepository } from "#src/module/billing/infrastructure/account.drizzle.repository";
import { createPaymentTransaction } from "#src/module/billing/infrastructure/payment.drizzle.repository";
import { CreateStudentUseCase } from "#src/module/student/application/create-student.use-case";
import { GetStudentUseCase } from "#src/module/student/application/get-student.use-case";
import { ListStudentsUseCase } from "#src/module/student/application/list-students.use-case";
import { UpdateStudentUseCase } from "#src/module/student/application/update-student.use-case";
import { createStudentModule } from "#src/module/student/student.api";
import {
  createStudentTransaction,
  StudentDrizzleRepository,
} from "#src/module/student/infrastructure/student.drizzle.repository";

const toActor = (id: string, role: ActorType["role"]): ActorType => ({
  userId: id,
  email: `${id}@example.com`,
  name: id,
  role,
});
const tutor = toActor("tutor-1", UserRole.Tutor);
const otherTutor = toActor("tutor-2", UserRole.Tutor);
const admin = toActor("admin-1", UserRole.Admin);
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });
const MISSING_ID = "00000000-0000-4000-8000-000000000000";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let students: StudentDrizzleRepository;
let createStudent: CreateStudentUseCase;
let getStudent: GetStudentUseCase;
let updateStudent: UpdateStudentUseCase;
let listStudents: ListStudentsUseCase;
let recordPayment: RecordPaymentUseCase;

beforeAll(async () => {
  database = await createTestDatabase();
  const { db } = database;
  await db.insert(userTable).values([tutor, otherTutor, admin].map(({ userId, ...user }) => ({ id: userId, ...user })));
  students = new StudentDrizzleRepository(db);
  const getBalances = new GetBalancesUseCase(new AccountDrizzleRepository(db));
  const billing: { api: BillingApiType } = {
    api: {
      getBalances: (ids) => getBalances.execute(ids),
      bindTo: (client) => new AccountDrizzleRepository(client),
    },
  };
  const deps = { db, modules: () => modules };
  const modules = {
    billing,
    group: createGroupModule(deps),
    lesson: createLessonModule(deps),
    profile: createProfileModule(deps),
    student: createStudentModule(deps),
  };
  createStudent = new CreateStudentUseCase(students, () => modules.profile.api);
  getStudent = new GetStudentUseCase(students);
  updateStudent = new UpdateStudentUseCase(createStudentTransaction(db, (tx) => modules.billing.api.bindTo(tx)));
  listStudents = new ListStudentsUseCase(
    students,
    () => modules.lesson.api,
    () => modules.billing.api,
  );
  recordPayment = new RecordPaymentUseCase(createPaymentTransaction(db, (tx) => modules.student.api.bindTo(tx)));
});

beforeEach(async () => {
  await database.db.delete(lessonTable);
  await database.db.delete(studentTable);
  await database.db.delete(tutorSettingsTable);
});

afterAll(async () => {
  await database.drop();
});

const add = (input: CreateStudentInputType, actor = tutor) => createStudent.execute(toScope(actor), input);

async function listNames(input: Partial<ListStudentsInputType> = {}, scope = toScope(tutor)): Promise<string[]> {
  const { items } = await listStudents.execute(scope, listStudentsInputSchema.parse(input));
  return items.map(({ name }) => name).sort();
}

async function archive(id: string) {
  const student = await students.findById(id);
  if (!student) {
    throw new Error("The student was not saved");
  }
  await students.update({ ...student, archivedAt: new Date() });
}

describe("the card", () => {
  it("needs only a name and takes the default currency of the tutor", async () => {
    expect(await add({ name: "Leo" })).toMatchObject({ currency: "USD" });
    await database.db.insert(tutorSettingsTable).values({ userId: tutor.userId, currency: "PLN" });

    const created = await add({ name: "Mia" });

    expect(created).toMatchObject({ name: "Mia", currency: "PLN", lessonPrice: null, email: null, payerName: null });
    expect(await getStudent.execute(toScope(tutor), { id: created.id })).toEqual(created);
  });

  it("changes only the given fields and clears a field with null", async () => {
    const created = await add({ name: "Mia", email: "mia@example.com", payerEmail: "mum@example.com", notes: "Shy" });

    await updateStudent.execute(toScope(tutor), { id: created.id, email: null, level: "B1" });

    expect(await getStudent.execute(toScope(tutor), { id: created.id })).toEqual({
      ...created,
      email: null,
      level: "B1",
    });
  });

  it("answers the same for another tutor's student and for a missing one", async () => {
    const { id } = await add({ name: "Mia" });

    for (const scope of [toScope(otherTutor), toScope(admin), toScope(admin, otherTutor)]) {
      for (const target of [id, MISSING_ID]) {
        const expected = { code: StudentErrorCode.NotFound };
        await expect(getStudent.execute(scope, { id: target })).rejects.toMatchObject(expected);
        await expect(updateStudent.execute(scope, { id: target, name: "Stolen" })).rejects.toMatchObject(expected);
      }
    }
    expect(await listNames()).toEqual(["Mia"]);
  });

  it("is open to an admin in the tutor's workspace", async () => {
    const { id } = await add({ name: "Mia" });

    await updateStudent.execute(toScope(admin, tutor), { id, name: "Mia Novak" });

    expect(await listNames({}, toScope(admin, tutor))).toEqual(["Mia Novak"]);
  });
});

describe("the list", () => {
  it("shows the next lesson of each student", async () => {
    const mia = await add({ name: "Mia" });
    await add({ name: "Leo" });
    const startsAt = new Date(Date.now() + 86_400_000);
    const lessonId = randomUUID();
    await database.db.insert(lessonTable).values({
      id: lessonId,
      tutorId: tutor.userId,
      studentId: mia.id,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 3_600_000),
      format: "uroko",
    });
    await database.db
      .insert(lessonParticipantTable)
      .values({ lessonId, studentId: mia.id, price: 25_00, currency: "USD" });

    const { items } = await listStudents.execute(toScope(tutor), listStudentsInputSchema.parse({}));

    expect(items.map(({ name, nextLessonAt }) => [name, nextLessonAt]).sort()).toEqual([
      ["Leo", null],
      ["Mia", startsAt],
    ]);
  });

  it("finds a part of a name in any case and takes % and _ literally", async () => {
    await add({ name: "Анна Петрова" });
    await add({ name: "100% Leo_B" });
    await add({ name: "Leo Brown" });

    expect(await listNames({ search: "петр" })).toEqual(["Анна Петрова"]);
    expect(await listNames({ search: "0% leo_" })).toEqual(["100% Leo_B"]);
    expect(await listNames({ search: "%" })).toEqual(["100% Leo_B"]);
  });

  it("filters by subject and status", async () => {
    const mia = await add({ name: "Mia", subject: "English" });
    const leo = await add({ name: "Leo", subject: "Maths" });
    await add({ name: "Sofia", subject: "English" });
    await archive(leo.id);
    await add({ name: "Foreign", subject: "Chess" }, otherTutor);

    expect(await listNames()).toEqual(["Mia", "Sofia"]);
    expect(await listNames({ status: "archived" })).toEqual(["Leo"]);
    expect(await listNames({ subject: "Maths" })).toEqual([]);
    expect(await students.listSubjects(tutor.userId)).toEqual(["English", "Maths"]);
    const { items } = await listStudents.execute(toScope(tutor), listStudentsInputSchema.parse({ search: "mia" }));
    expect(items).toEqual([
      {
        id: mia.id,
        name: "Mia",
        subject: "English",
        createdAt: mia.createdAt,
        nextLessonAt: null,
        debt: null,
      },
    ]);
  });
});

describe("money of a student", () => {
  const payment = { amount: 30_00, paidOn: "2026-03-05", method: "cash" as const, comment: null };

  async function charge(studentId: string, amount: number) {
    const chargedAt = new Date("2026-03-01T10:00:00Z");
    await database.db
      .insert(chargeTable)
      .values({ id: crypto.randomUUID(), studentId, kind: "manual", amount, currency: "USD", chargedAt });
  }

  it("shows the debt in the list, and the filter leaves only debtors of this tutor", async () => {
    const mia = await add({ name: "Mia" });
    const leo = await add({ name: "Leo" });
    await add({ name: "Sofia" });
    const stranger = await add({ name: "Stranger" }, otherTutor);
    await Promise.all([mia, leo, stranger].map(({ id }) => charge(id, 25_00)));
    await recordPayment.execute(toScope(tutor), { studentId: leo.id, ...payment });

    const { items } = await listStudents.execute(toScope(tutor), listStudentsInputSchema.parse({}));

    expect(Object.fromEntries(items.map(({ name, debt }) => [name, debt]))).toEqual({
      Mia: { amount: 25_00, currency: "USD" },
      Leo: null,
      Sofia: null,
    });
    expect(await listNames({ balance: "debt" })).toEqual(["Mia"]);
    expect(await listNames({ balance: "debt", search: "leo" })).toEqual([]);
  });

  it("lets the currency change only before the first charge or payment", async () => {
    const mia = await add({ name: "Mia" });
    const change = (currency: "EUR" | "USD" | "GBP") =>
      updateStudent.execute(toScope(tutor), { id: mia.id, name: "Mia N.", currency });

    expect(await change("EUR")).toMatchObject({ currency: "EUR" });
    await recordPayment.execute(toScope(tutor), { studentId: mia.id, ...payment });

    await expect(change("GBP")).rejects.toMatchObject({ code: StudentErrorCode.CurrencyLocked });
    expect(await change("EUR")).toMatchObject({ name: "Mia N.", currency: "EUR" });
  });

  it("never leaves a payment in another currency when both happen at the same moment", async () => {
    for (let attempt = 0; attempt < 10; attempt++) {
      const mia = await add({ name: `Mia ${attempt}` });
      const [paid] = await Promise.all([
        recordPayment.execute(toScope(tutor), { studentId: mia.id, ...payment }),
        updateStudent.execute(toScope(tutor), { id: mia.id, currency: "EUR" }).catch(() => null),
      ]);

      expect((await getStudent.execute(toScope(tutor), { id: mia.id })).currency).toBe(paid.currency);
    }
  });
});
