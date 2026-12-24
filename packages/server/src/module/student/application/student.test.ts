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
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CreateStudentUseCase } from "#src/module/student/application/create-student.use-case";
import { FindRelationsQuery } from "#src/module/student/application/find-relations.query";
import { GetStudentUseCase } from "#src/module/student/application/get-student.use-case";
import { ListStudentsUseCase } from "#src/module/student/application/list-students.use-case";
import type { StudentDebtType } from "#src/module/student/application/port/student.port";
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
const otherPupil = toActor("pupil-2", UserRole.Student);
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });
const MISSING_ID = "00000000-0000-4000-8000-000000000000";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let students: StudentDrizzleRepository;
let createStudent: CreateStudentUseCase;
let getStudent: GetStudentUseCase;
let updateStudent: UpdateStudentUseCase;
let listStudents: ListStudentsUseCase;
let relations: FindRelationsQuery;
let debts: StudentDebtType[];
let nextLessons: Map<string, Date>;

beforeAll(async () => {
  database = await createTestDatabase();
  const { db } = database;
  await db
    .insert(userTable)
    .values([tutor, otherTutor, admin, pupil, otherPupil].map(({ userId, ...user }) => ({ id: userId, ...user })));
  const billing = {
    listDebts: () => Promise.resolve(debts),
    hasRecords: (id: string) => Promise.resolve(debts.some(({ studentId }) => studentId === id)),
  };
  students = new StudentDrizzleRepository(db);
  createStudent = new CreateStudentUseCase(students, {
    getTutorSettings: () => Promise.resolve({ currency: "EUR" }),
  });
  getStudent = new GetStudentUseCase(students);
  updateStudent = new UpdateStudentUseCase(createStudentTransaction(db), billing);
  listStudents = new ListStudentsUseCase(students, { findNextLessons: () => Promise.resolve(nextLessons) }, billing);
  relations = new FindRelationsQuery(students);
});

beforeEach(async () => {
  debts = [];
  nextLessons = new Map();
  await database.db.delete(studentTable);
});

afterAll(async () => {
  await database.drop();
});

const add = (input: CreateStudentInputType, actor = tutor) => createStudent.execute(toScope(actor), input);

async function listNames(input: Partial<ListStudentsInputType> = {}, scope = toScope(tutor)): Promise<string[]> {
  const { items } = await listStudents.execute(scope, listStudentsInputSchema.parse(input));
  return items.map(({ name }) => name).sort();
}

async function change(id: string, changes: { userId?: string; archivedAt?: Date; disconnectedAt?: Date }) {
  const student = await students.findById(id);
  if (!student) {
    throw new Error("The student was not saved");
  }
  await students.update({ ...student, ...changes });
}

describe("the card", () => {
  it("needs only a name and takes the currency of the tutor", async () => {
    const created = await add({ name: "Mia" });

    expect(created).toMatchObject({ name: "Mia", currency: "EUR", lessonPrice: null, email: null, payerName: null });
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

  it("keeps the currency once there are charges or payments", async () => {
    const { id } = await add({ name: "Mia", currency: "EUR" });
    await updateStudent.execute(toScope(tutor), { id, currency: "USD" });
    debts = [{ studentId: id, amount: 25_00, currency: "USD" }];

    await expect(updateStudent.execute(toScope(tutor), { id, currency: "GBP" })).rejects.toMatchObject({
      code: StudentErrorCode.CurrencyLocked,
    });
    const renamed = await updateStudent.execute(toScope(tutor), { id, currency: "USD", name: "Mia Novak" });

    expect(renamed).toMatchObject({ name: "Mia Novak", currency: "USD" });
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
  it("finds a part of a name in any case and takes % and _ literally", async () => {
    await add({ name: "Анна Петрова" });
    await add({ name: "100% Leo_B" });
    await add({ name: "Leo Brown" });

    expect(await listNames({ search: "петр" })).toEqual(["Анна Петрова"]);
    expect(await listNames({ search: "0% leo_" })).toEqual(["100% Leo_B"]);
    expect(await listNames({ search: "%" })).toEqual(["100% Leo_B"]);
  });

  it("filters by subject, debt and status, and shows the debt and the next lesson", async () => {
    const mia = await add({ name: "Mia", subject: "English" });
    const leo = await add({ name: "Leo", subject: "Maths" });
    await add({ name: "Sofia", subject: "English" });
    await change(leo.id, { archivedAt: new Date() });
    await add({ name: "Foreign", subject: "Chess" }, otherTutor);
    debts = [mia, leo].map(({ id }) => ({ studentId: id, amount: 25_00, currency: "EUR" as const }));
    const nextLessonAt = new Date("2026-12-28T10:00:00Z");
    nextLessons = new Map([[mia.id, nextLessonAt]]);

    expect(await listNames()).toEqual(["Mia", "Sofia"]);
    expect(await listNames({ status: "archived" })).toEqual(["Leo"]);
    expect(await listNames({ subject: "Maths" })).toEqual([]);
    expect(await listNames({ debt: "without" })).toEqual(["Sofia"]);
    expect(await students.listSubjects(tutor.userId)).toEqual(["English", "Maths"]);
    const { items } = await listStudents.execute(toScope(tutor), listStudentsInputSchema.parse({ debt: "with" }));
    expect(items).toEqual([
      {
        id: mia.id,
        name: "Mia",
        subject: "English",
        createdAt: mia.createdAt,
        nextLessonAt,
        debt: { amount: 25_00, currency: "EUR" },
      },
    ]);
  });

  it("shows everyone without a debt and nobody with one when there are no debts", async () => {
    await add({ name: "Mia" });

    expect(await listNames({ debt: "without" })).toEqual(["Mia"]);
    expect(await listNames({ debt: "with" })).toEqual([]);
  });
});

describe("the relation of a student and a tutor", () => {
  it("is seen only by its own tutor and its own student", async () => {
    const { id } = await add({ name: "Mia" });
    await change(id, { userId: pupil.userId });

    for (const party of [tutor, pupil]) {
      expect(await relations.findOne(toScope(party), id)).toMatchObject({ studentId: id, state: "active" });
    }
    for (const stranger of [otherTutor, otherPupil, admin]) {
      expect(await relations.findOne(toScope(stranger), id)).toBeNull();
    }
    expect(await relations.listByUser(pupil.userId)).toHaveLength(1);
    expect(await relations.listByUser(otherPupil.userId)).toEqual([]);
  });

  it("tells an archived student from a disconnected one", async () => {
    const { id } = await add({ name: "Mia" });

    await change(id, { archivedAt: new Date() });
    expect(await relations.findOne(toScope(tutor), id)).toMatchObject({ state: "archived" });

    await change(id, { disconnectedAt: new Date() });
    expect(await relations.findOne(toScope(tutor), id)).toMatchObject({ state: "disconnected" });
  });
});
