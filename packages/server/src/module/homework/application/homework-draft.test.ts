import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { HomeworkErrorCode } from "@workspace/contract/homework/homework.error-code";
import { HomeworkView, type HomeworkViewType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { homeworkTable, homeworkWorkTable } from "@workspace/database/schema/homework.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CreateHomeworkUseCase } from "#src/module/homework/application/create-homework.use-case";
import { DeleteHomeworkUseCase } from "#src/module/homework/application/delete-homework.use-case";
import { GetHomeworkUseCase } from "#src/module/homework/application/get-homework.use-case";
import { ListHomeworkUseCase } from "#src/module/homework/application/list-homework.use-case";
import { SaveToLibraryUseCase } from "#src/module/homework/application/save-to-library.use-case";
import { UpdateHomeworkUseCase } from "#src/module/homework/application/update-homework.use-case";
import {
  createHomeworkTransaction,
  HomeworkDrizzleRepository,
} from "#src/module/homework/infrastructure/homework.drizzle.repository";

const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const otherTutor: ActorType = { userId: "tutor-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const admin: ActorType = { userId: "admin-1", email: "admin@example.com", name: "Admin", role: UserRole.Admin };
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });
const scope = toScope(tutor);
const content = {
  title: "Essay",
  description: "Two pages about autumn",
  links: ["https://example.com/autumn"],
  dueAt: new Date("2027-01-10T18:00:00Z"),
};

describe("homework drafts and library", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let createHomework: CreateHomeworkUseCase;
  let getHomework: GetHomeworkUseCase;
  let listHomework: ListHomeworkUseCase;
  let updateHomework: UpdateHomeworkUseCase;
  let saveToLibrary: SaveToLibraryUseCase;
  let deleteHomework: DeleteHomeworkUseCase;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db
      .insert(userTable)
      .values([tutor, otherTutor, admin].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    const homework = new HomeworkDrizzleRepository(db);
    const transaction = createHomeworkTransaction(db);
    createHomework = new CreateHomeworkUseCase(homework);
    getHomework = new GetHomeworkUseCase(homework);
    listHomework = new ListHomeworkUseCase(homework);
    updateHomework = new UpdateHomeworkUseCase(transaction);
    saveToLibrary = new SaveToLibraryUseCase(transaction);
    deleteHomework = new DeleteHomeworkUseCase(transaction);
  });

  beforeEach(async () => {
    await database.db.delete(homeworkTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  async function listTitles(view: HomeworkViewType, reader = scope): Promise<string[]> {
    const { items } = await listHomework.execute(reader, { view, limit: 20 });
    return items.map(({ title }) => title);
  }

  async function insertAssigned(status: "assigned" | "submitted"): Promise<string> {
    const { id } = await createHomework.execute(scope, content);
    const studentId = randomUUID();
    await database.db
      .insert(studentTable)
      .values({ id: studentId, tutorId: tutor.userId, name: "Ann", currency: "USD" });
    await database.db.insert(homeworkWorkTable).values({
      id: randomUUID(),
      homeworkId: id,
      studentId,
      status,
      submittedAt: status === "submitted" ? new Date() : null,
    });
    await database.db.update(homeworkTable).set({ assignedAt: new Date() }).where(eq(homeworkTable.id, id));
    return id;
  }

  it("copies homework to the library without its due date and keeps the original", async () => {
    const draft = await createHomework.execute(scope, content);

    const template = await saveToLibrary.execute(scope, { id: draft.id });
    await updateHomework.execute(scope, { ...content, id: draft.id, title: "Changed essay" });

    expect(await getHomework.execute(scope, { id: template.id })).toMatchObject({
      ...content,
      dueAt: null,
      view: HomeworkView.Template,
    });
    expect(await listTitles(HomeworkView.Template)).toEqual(["Essay"]);
    expect(await listTitles(HomeworkView.Draft)).toEqual(["Changed essay"]);
  });

  it("marks a change only when assigned homework really changes", async () => {
    const draft = await createHomework.execute(scope, content);
    const assignedId = await insertAssigned("assigned");

    const changedDraft = await updateHomework.execute(scope, { ...content, id: draft.id, title: "New" });
    const savedAgain = await updateHomework.execute(scope, { ...content, id: assignedId });
    const changed = await updateHomework.execute(scope, { ...content, id: assignedId, dueAt: null });

    expect(changedDraft.changedAt).toBeNull();
    expect(savedAgain.changedAt).toBeNull();
    expect(changed.changedAt).toBeInstanceOf(Date);

    const repeated = await updateHomework.execute(scope, { ...content, id: assignedId, dueAt: null });
    expect(repeated.changedAt).toEqual(changed.changedAt);
  });

  it("does not delete homework with submitted work", async () => {
    const untouchedId = await insertAssigned("assigned");
    const submittedId = await insertAssigned("submitted");

    await deleteHomework.execute(scope, { id: untouchedId });
    await expect(deleteHomework.execute(scope, { id: submittedId })).rejects.toMatchObject({
      code: HomeworkErrorCode.HasSubmissions,
    });

    const { items } = await listHomework.execute(scope, { view: HomeworkView.Assigned, limit: 20 });
    expect(items).toMatchObject([{ id: submittedId, workCounts: { assigned: 0, submitted: 1 } }]);
  });

  it("hides homework from another tutor and shows it to an admin in the tutor's workspace", async () => {
    const { id } = await createHomework.execute(scope, content);

    for (const outsider of [toScope(otherTutor), toScope(admin)]) {
      const attempts = [
        getHomework.execute(outsider, { id }),
        updateHomework.execute(outsider, { ...content, id, title: "Stolen" }),
        saveToLibrary.execute(outsider, { id }),
        deleteHomework.execute(outsider, { id }),
      ];
      for (const attempt of await Promise.allSettled(attempts)) {
        expect(attempt).toMatchObject({ status: "rejected", reason: { code: HomeworkErrorCode.NotFound } });
      }
      expect(await listTitles(HomeworkView.Draft, outsider)).toEqual([]);
    }
    expect(await listTitles(HomeworkView.Draft, toScope(admin, tutor))).toEqual(["Essay"]);
  });
});
