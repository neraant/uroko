import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ListStudentOptionsUseCase } from "#src/module/student/application/list-student-options.use-case";
import { StudentRelationQuery } from "#src/module/student/application/student-relation.query";
import { StudentRelationDrizzleRepository } from "#src/module/student/infrastructure/student-relation.drizzle.repository";

const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const otherTutor: ActorType = { userId: "tutor-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const mia: ActorType = { userId: "mia", email: "mia@example.com", name: "Mia", role: UserRole.Student };
const admin: ActorType = { userId: "admin-1", email: "admin@example.com", name: "Admin", role: UserRole.Admin };
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });

describe("relation of a tutor and a student", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let relations: StudentRelationQuery;
  let listOptions: ListStudentOptionsUseCase;

  beforeAll(async () => {
    database = await createTestDatabase();
    await database.db
      .insert(userTable)
      .values(
        [tutor, otherTutor, mia, admin].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })),
      );
    const students = new StudentRelationDrizzleRepository(database.db);
    relations = new StudentRelationQuery(students);
    listOptions = new ListStudentOptionsUseCase(students);
  });

  beforeEach(async () => {
    await database.db.delete(studentTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  async function addStudent(card: Partial<typeof studentTable.$inferInsert> = {}): Promise<string> {
    const id = randomUUID();
    await database.db.insert(studentTable).values({ id, tutorId: tutor.userId, name: "Mia", currency: "EUR", ...card });
    return id;
  }

  it.each([
    ["active", false, {}],
    ["archived", true, { archivedAt: new Date() }],
    ["disconnected", false, { disconnectedAt: new Date() }],
    ["disconnected", true, { archivedAt: new Date(), disconnectedAt: new Date() }],
  ])("gives %s access when the archive mark is %s", async (access, isArchived, card) => {
    const id = await addStudent(card);

    expect(await relations.find(id)).toMatchObject({ id, access, isArchived });
  });

  it("leaves out the students of another tutor", async () => {
    const own = await addStudent();
    const foreign = await addStudent({ tutorId: otherTutor.userId });

    const found = await relations.listOfTutor(tutor.userId, [own, foreign, randomUUID()]);

    expect(found.map(({ id }) => id)).toEqual([own]);
  });

  it("keeps an archived tutor for a signed-in student and drops the one who disconnected them", async () => {
    const archived = await addStudent({ userId: mia.userId, archivedAt: new Date() });
    await addStudent({ tutorId: otherTutor.userId, userId: mia.userId, disconnectedAt: new Date() });
    await addStudent();

    expect((await relations.listOfUser(mia.userId)).map(({ id }) => id)).toEqual([archived]);
  });

  it("offers the students of the workspace who are not archived, with or without an account", async () => {
    await addStudent({ name: "Without account" });
    await addStudent({ name: "Disconnected", userId: mia.userId, disconnectedAt: new Date(), lessonPrice: 25_00 });
    await addStudent({ name: "Archived", archivedAt: new Date() });
    await addStudent({ name: "Foreign", tutorId: otherTutor.userId });

    const options = await listOptions.execute(toScope(admin, tutor));

    expect(options.map(({ name, lessonPrice }) => [name, lessonPrice])).toEqual([
      ["Disconnected", 25_00],
      ["Without account", null],
    ]);
    expect(await listOptions.execute(toScope(admin))).toEqual([]);
  });
});
