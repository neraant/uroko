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
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { tutorSettingsTable } from "@workspace/database/schema/profile.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { RecordPaymentUseCase } from "#src/module/billing/application/record-payment.use-case";
import { createPaymentTransaction } from "#src/module/billing/infrastructure/payment.drizzle.repository";
import { CreateStudentUseCase } from "#src/module/student/application/create-student.use-case";
import { GetStudentUseCase } from "#src/module/student/application/get-student.use-case";
import { ListStudentsUseCase } from "#src/module/student/application/list-students.use-case";
import { UpdateStudentUseCase } from "#src/module/student/application/update-student.use-case";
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
const pupil = toActor("pupil-1", UserRole.Student);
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
  await db
    .insert(userTable)
    .values([tutor, otherTutor, admin, pupil].map(({ userId, ...user }) => ({ id: userId, ...user })));
  students = new StudentDrizzleRepository(db);
  const { modules } = createTestApp(db);
  createStudent = new CreateStudentUseCase(students, () => modules.profile.api);
  getStudent = new GetStudentUseCase(students);
  updateStudent = new UpdateStudentUseCase(
    createStudentTransaction(db, (tx) => ({ accounts: modules.billing.api.bindTo(tx) })),
  );
  listStudents = new ListStudentsUseCase(
    students,
    () => modules.lesson.api,
    () => modules.group.api,
    () => modules.billing.api,
  );
  recordPayment = new RecordPaymentUseCase(createPaymentTransaction(db, (tx) => modules.student.api.bindTo(tx)));
});

beforeEach(async () => {
  await database.db.delete(chargeTable);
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

async function change(id: string, changes: { userId?: string; archivedAt?: Date }) {
  const student = await students.findById(id);
  if (!student) {
    throw new Error("The student was not saved");
  }
  await students.update({ ...student, ...changes });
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

  it("stays closed to the student it is about, because it holds the tutor's notes", async () => {
    const { id } = await add({ name: "Mia", notes: "Shy" });
    await change(id, { userId: pupil.userId });

    await expect(getStudent.execute(toScope(pupil), { id })).rejects.toMatchObject({ code: StudentErrorCode.NotFound });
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

  it("filters by a group of the same tutor only", async () => {
    const [mia, , eva] = [
      await add({ name: "Mia" }),
      await add({ name: "Leo" }),
      await add({ name: "Eva" }, otherTutor),
    ];
    const [ownGroupId, otherGroupId, emptyGroupId] = [randomUUID(), randomUUID(), randomUUID()];
    const group = { name: "A2", lessonPrice: 15_00, currency: "EUR" };
    await database.db.insert(groupTable).values([
      { ...group, id: ownGroupId, tutorId: tutor.userId },
      { ...group, id: emptyGroupId, tutorId: tutor.userId },
      { ...group, id: otherGroupId, tutorId: otherTutor.userId },
    ]);
    await database.db.insert(groupMemberTable).values([
      { groupId: ownGroupId, studentId: mia.id },
      { groupId: otherGroupId, studentId: eva.id },
    ]);

    expect(await listNames({ groupId: ownGroupId })).toEqual(["Mia"]);
    expect(await listNames({ groupId: emptyGroupId })).toEqual([]);
    expect(await listNames({ groupId: otherGroupId })).toEqual([]);
  });

  async function readPages(limit: number): Promise<string[][]> {
    const pages: string[][] = [];
    let cursor: string | undefined;
    do {
      const page = await listStudents.execute(toScope(tutor), listStudentsInputSchema.parse({ limit, cursor }));
      pages.push(page.items.map(({ name }) => name));
      cursor = page.nextCursor ?? undefined;
    } while (cursor !== undefined && pages.length < 20);
    return pages;
  }

  async function insertCreatedAt(rows: Record<string, string>) {
    await database.db.insert(studentTable).values(
      Object.entries(rows).map(([name, createdAt]) => ({
        id: randomUUID(),
        tutorId: tutor.userId,
        name,
        currency: "USD",
        createdAt: sql`${createdAt}`,
      })),
    );
  }

  it("pages from the newest to the oldest", async () => {
    await insertCreatedAt({
      "2nd": "2026-01-02T00:00:00Z",
      "4th": "2026-01-04T00:00:00Z",
      "1st": "2026-01-01T00:00:00Z",
      "3rd": "2026-01-03T00:00:00Z",
    });

    expect(await readPages(3)).toEqual([["4th", "3rd", "2nd"], ["1st"]]);
    expect(await readPages(2)).toEqual([
      ["4th", "3rd"],
      ["2nd", "1st"],
    ]);
  });

  it.each([
    ["equal", ["2026-01-01T00:00:00.123Z", "2026-01-01T00:00:00.123Z", "2026-01-01T00:00:00.123Z"]],
    [
      "less than a millisecond apart",
      ["2026-01-01T00:00:00.123100Z", "2026-01-01T00:00:00.123200Z", "2026-01-01T00:00:00.123300Z"],
    ],
  ])("neither skips nor repeats students whose creation times are %s", async (_name, times) => {
    await insertCreatedAt(Object.fromEntries(times.map((createdAt, index) => [`Student ${index}`, createdAt])));

    const pages = await readPages(1);

    expect(pages).toHaveLength(3);
    expect(pages.flat().sort()).toEqual(["Student 0", "Student 1", "Student 2"]);
  });

  it("filters by subject and status", async () => {
    const mia = await add({ name: "Mia", subject: "English" });
    const leo = await add({ name: "Leo", subject: "Maths" });
    await add({ name: "Sofia", subject: "English" });
    await change(leo.id, { archivedAt: new Date() });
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
    const changeCurrency = (currency: "EUR" | "USD" | "GBP") =>
      updateStudent.execute(toScope(tutor), { id: mia.id, name: "Mia N.", currency });

    expect(await changeCurrency("EUR")).toMatchObject({ currency: "EUR" });
    await recordPayment.execute(toScope(tutor), { studentId: mia.id, ...payment });

    await expect(changeCurrency("GBP")).rejects.toMatchObject({ code: StudentErrorCode.CurrencyLocked });
    expect(await changeCurrency("EUR")).toMatchObject({ name: "Mia N.", currency: "EUR" });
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
