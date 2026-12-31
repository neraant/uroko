import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { FileErrorCode } from "@workspace/contract/file/file.error-code";
import { HomeworkErrorCode } from "@workspace/contract/homework/homework.error-code";
import {
  type CreateHomeworkInputType,
  HomeworkView,
  type HomeworkViewType,
} from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { homeworkTable, homeworkWorkTable } from "@workspace/database/schema/homework.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import { notificationTable } from "@workspace/database/schema/notification.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { createHomeworkUseCases } from "#src/module/homework/homework.api";
import { createOutboxModule } from "#src/module/outbox/outbox.api";
import { createLogger } from "#src/shared/log/app.logger";

const toUser = (id: string, role: ActorType["role"]): ActorType => ({
  userId: id,
  email: `${id}@example.com`,
  name: id,
  role,
});
const tutor = toUser("tutor", UserRole.Tutor);
const otherTutor = toUser("other-tutor", UserRole.Tutor);
const admin = toUser("admin", UserRole.Admin);
const leoUser = toUser("leo", UserRole.Student);
const miaUser = toUser("mia", UserRole.Student);
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });
const scope = toScope(tutor);

const LEO = randomUUID();
const MIA = randomUUID();
const NO_ACCOUNT = randomUUID();
const ARCHIVED = randomUUID();
const FOREIGN = randomUUID();
const GROUP = randomUUID();
const FOREIGN_LESSON = randomUUID();

const draft: CreateHomeworkInputType = {
  title: "Essay",
  description: "Two pages about autumn",
  links: ["https://example.com/autumn"],
  fileIds: [],
  dueAt: new Date("2099-01-10T18:00:00Z"),
  groupId: null,
  studentIds: [LEO],
  lessonId: null,
  isAssigned: false,
};
const assigned = { ...draft, isAssigned: true };

describe("homework", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;
  let useCases: ReturnType<typeof createHomeworkUseCases>;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db
      .insert(userTable)
      .values([tutor, otherTutor, admin, leoUser, miaUser].map(({ userId, ...user }) => ({ id: userId, ...user })));
    await db.insert(groupTable).values({
      id: GROUP,
      tutorId: tutor.userId,
      name: "A2",
      lessonPrice: 0,
      currency: "EUR",
    });

    app = createTestApp(db);
    const logger = createLogger("silent");
    const outbox = createOutboxModule({ db, logger, job: { wake: () => Promise.resolve() } });
    useCases = createHomeworkUseCases({
      db,
      outbox: outbox.api,
      modules: () => app.modules,
    });
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(homeworkTable);
    await db.delete(fileTable);
    await db.delete(lessonTable);
    await db.delete(studentTable);
    const currency = "EUR";
    await db.insert(studentTable).values([
      { id: LEO, tutorId: tutor.userId, userId: leoUser.userId, name: "Leo", currency },
      { id: MIA, tutorId: tutor.userId, userId: miaUser.userId, name: "Mia", currency },
      { id: NO_ACCOUNT, tutorId: tutor.userId, name: "Sofia", currency },
      { id: ARCHIVED, tutorId: tutor.userId, name: "Old", currency, archivedAt: new Date() },
      { id: FOREIGN, tutorId: otherTutor.userId, userId: leoUser.userId, name: "Leo", currency },
    ]);
    await db.insert(groupMemberTable).values([
      { groupId: GROUP, studentId: LEO },
      { groupId: GROUP, studentId: MIA },
    ]);
    await db.insert(lessonTable).values({
      id: FOREIGN_LESSON,
      tutorId: otherTutor.userId,
      studentId: FOREIGN,
      startsAt: new Date("2027-01-01T10:00:00Z"),
      endsAt: new Date("2027-01-01T11:00:00Z"),
      format: "uroko",
    });
  });

  afterAll(async () => {
    await database.drop();
  });

  const create = async (input: CreateHomeworkInputType) => (await useCases.createHomework.execute(scope, input)).id;
  const update = (id: string, input: CreateHomeworkInputType) =>
    useCases.updateHomework.execute(scope, { ...input, id });
  const get = (id: string) => useCases.getHomework.execute(scope, { id });
  const readStudentIds = async (id: string) => (await get(id)).works.map(({ studentId }) => studentId);
  const listTitles = async (view: HomeworkViewType, reader = scope) =>
    (await useCases.listHomework.execute(reader, { view, limit: 20 })).items.map(({ title }) => title);
  const listMine = async (user: ActorType) =>
    (await useCases.listMyHomework.execute(toScope(user), { limit: 20 })).items;

  const submit = (homeworkId: string, user: ActorType, text = "My answer", fileIds: string[] = []) =>
    useCases.submitHomework.execute(toScope(user), { id: homeworkId, text, fileIds });

  const passDueDate = (id: string) => update(id, { ...assigned, dueAt: new Date("2020-01-01T00:00:00Z") });

  const readNotified = () =>
    database.db
      .select({ userId: notificationTable.userId, studentId: notificationTable.studentId })
      .from(notificationTable)
      .orderBy(asc(notificationTable.userId));

  it("hides a draft from its student until it is assigned, then notifies them once", async () => {
    const id = await create(draft);
    expect(await listMine(leoUser)).toEqual([]);
    await expect(useCases.getMyHomework.execute(toScope(leoUser), { id })).rejects.toMatchObject({
      code: HomeworkErrorCode.NotFound,
    });
    expect(await readNotified()).toEqual([]);

    await update(id, assigned);
    await update(id, assigned);

    expect(await listMine(leoUser)).toMatchObject([{ id, status: "assigned", tutorName: "tutor", isLate: false }]);
    expect(await readNotified()).toEqual([{ userId: leoUser.userId, studentId: LEO }]);
  });

  it("gives a part of a group only to the chosen members", async () => {
    const id = await create({ ...assigned, groupId: GROUP, studentIds: [LEO] });

    expect(await readStudentIds(id)).toEqual([LEO]);
    expect(await listMine(leoUser)).toHaveLength(1);
    expect(await listMine(miaUser)).toEqual([]);
    await expect(useCases.getMyHomework.execute(toScope(miaUser), { id })).rejects.toMatchObject({
      code: HomeworkErrorCode.NotFound,
    });
  });

  it("gives homework to a student without an account and notifies nobody", async () => {
    const id = await create({ ...assigned, studentIds: [NO_ACCOUNT] });

    expect(await readStudentIds(id)).toEqual([NO_ACCOUNT]);
    expect(await readNotified()).toEqual([]);
  });

  it.each([
    ["no students", { studentIds: [] }, HomeworkErrorCode.NoStudents],
    ["a due date in the past", { dueAt: new Date("2020-01-01") }, HomeworkErrorCode.DueInPast],
    ["a student of another tutor", { studentIds: [LEO, FOREIGN] }, HomeworkErrorCode.StudentUnavailable],
    ["an archived student", { studentIds: [ARCHIVED] }, HomeworkErrorCode.StudentUnavailable],
    ["a student outside the group", { groupId: GROUP, studentIds: [NO_ACCOUNT] }, HomeworkErrorCode.StudentUnavailable],
    ["a lesson of another tutor", { lessonId: FOREIGN_LESSON }, HomeworkErrorCode.LessonUnavailable],
  ])("refuses to assign with %s and saves nothing", async (_name, changes, code) => {
    await expect(create({ ...assigned, ...changes })).rejects.toMatchObject({ code });

    expect(await listTitles(HomeworkView.Assigned)).toEqual([]);
    expect(await readNotified()).toEqual([]);
  });

  it("adds a student to assigned homework and removes one who has not submitted", async () => {
    const id = await create(assigned);

    await update(id, { ...assigned, studentIds: [LEO, MIA] });
    expect((await readNotified()).map(({ studentId }) => studentId)).toEqual([LEO, MIA]);

    await update(id, { ...assigned, studentIds: [MIA] });
    expect(await readStudentIds(id)).toEqual([MIA]);

    await submit(id, miaUser);
    await expect(update(id, { ...assigned, studentIds: [LEO] })).rejects.toMatchObject({
      code: HomeworkErrorCode.HasSubmissions,
    });
    expect(await readStudentIds(id)).toEqual([MIA]);
  });

  it("keeps the homework of a student who has left the group", async () => {
    const id = await create({ ...assigned, groupId: GROUP, studentIds: [LEO, MIA] });
    await database.db.delete(groupMemberTable).where(eq(groupMemberTable.studentId, LEO));

    await update(id, { ...assigned, title: "New", groupId: GROUP, studentIds: [LEO, MIA] });

    expect(await listMine(leoUser)).toMatchObject([{ title: "New" }]);
  });

  it("shows a note about a change only to students who had the homework before it", async () => {
    const id = await create(assigned);
    const readNote = async (user: ActorType) => (await useCases.getMyHomework.execute(toScope(user), { id })).changedAt;

    await update(id, assigned);
    expect(await readNote(leoUser)).toBeNull();

    await update(id, { ...assigned, description: "Three pages" });
    await update(id, { ...assigned, description: "Three pages", studentIds: [LEO, MIA] });

    expect(await readNote(leoUser)).toBeInstanceOf(Date);
    expect(await readNote(miaUser)).toBeNull();
  });

  it("marks work as late by the current due date", async () => {
    const id = await create(assigned);
    await passDueDate(id);
    await submit(id, leoUser);
    expect((await get(id)).works).toMatchObject([{ status: "submitted", isLate: true }]);

    await update(id, { ...assigned, dueAt: new Date("2099-01-12T00:00:00Z") });

    expect((await get(id)).works).toMatchObject([{ isLate: false }]);
  });

  it("closes homework for a disconnected student and leaves it open to an archived one", async () => {
    const id = await create({ ...assigned, studentIds: [LEO, MIA] });
    await database.db.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, LEO));
    await database.db.update(studentTable).set({ archivedAt: new Date() }).where(eq(studentTable.id, MIA));

    expect(await listMine(leoUser)).toEqual([]);
    expect(await listMine(miaUser)).toMatchObject([{ id }]);
  });

  it("copies homework to the library without students and a due date, and keeps the original", async () => {
    const id = await create(assigned);

    const template = await useCases.saveToLibrary.execute(scope, { id });
    await update(id, { ...assigned, title: "Changed" });

    expect(await get(template.id)).toMatchObject({
      view: HomeworkView.Template,
      title: "Essay",
      links: draft.links,
      dueAt: null,
      works: [],
    });
    await update(template.id, { ...assigned, title: "Better essay" });
    expect(await listTitles(HomeworkView.Template)).toEqual(["Better essay"]);
    expect(await listTitles(HomeworkView.Assigned)).toEqual(["Changed"]);
    expect(await readStudentIds(template.id)).toEqual([]);
  });

  it("does not delete homework with submitted work", async () => {
    const untouched = await create(assigned);
    const submitted = await create(assigned);
    await submit(submitted, leoUser);

    await useCases.deleteHomework.execute(scope, { id: untouched });
    await expect(useCases.deleteHomework.execute(scope, { id: submitted })).rejects.toMatchObject({
      code: HomeworkErrorCode.HasSubmissions,
    });

    expect((await listMine(leoUser)).map(({ id }) => id)).toEqual([submitted]);
  });

  describe("unfinished homework of a student", () => {
    const listUnfinished = (reader: ScopeType, page: { cursor?: string; limit: number } = { limit: 20 }) =>
      useCases.listUnfinished.execute(reader, page);
    const readTitles = async (reader = toScope(leoUser)) =>
      (await listUnfinished(reader)).items.map(({ title }) => title);
    const createFor = (title: string, dueAt: Date | null) => create({ ...assigned, title, dueAt });
    const setStatus = (id: string, status: "needs_changes" | "accepted") =>
      database.db.update(homeworkWorkTable).set({ status }).where(eq(homeworkWorkTable.homeworkId, id));

    it("goes by due date page by page, and homework without a date comes last", async () => {
      await createFor("No date", null);
      await createFor("Later", new Date("2099-02-01T00:00:00Z"));
      await createFor("No date too", null);
      await passDueDate(await createFor("Overdue", null));
      await createFor("Sooner", new Date("2099-01-01T00:00:00Z"));

      const titles: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await listUnfinished(toScope(leoUser), { limit: 2, cursor });
        titles.push(...page.items.map(({ title }) => title));
        cursor = page.nextCursor ?? undefined;
      } while (cursor);

      expect(titles.slice(0, 3)).toEqual(["Essay", "Sooner", "Later"]);
      expect(titles.slice(3).sort()).toEqual(["No date", "No date too"]);
    });

    it("leaves out drafts, submitted and accepted work and brings back work that needs changes", async () => {
      await create({ ...draft, title: "Draft" });
      const id = await createFor("Essay", assigned.dueAt);
      expect(await readTitles()).toEqual(["Essay"]);

      await submit(id, leoUser);
      expect(await readTitles()).toEqual([]);

      await setStatus(id, "needs_changes");
      expect(await readTitles()).toEqual(["Essay"]);

      await setStatus(id, "accepted");
      expect(await readTitles()).toEqual([]);
    });

    it("is overdue only while nothing was submitted, not when it was returned after the date", async () => {
      const id = await create(assigned);
      const readItem = async () => (await listUnfinished(toScope(leoUser))).items[0];
      expect(await readItem()).toMatchObject({ isOverdue: false, status: "assigned" });

      await passDueDate(id);
      expect(await readItem()).toMatchObject({ isOverdue: true });

      await submit(id, leoUser);
      await setStatus(id, "needs_changes");
      expect(await readItem()).toMatchObject({ isOverdue: false, status: "needs_changes" });
    });

    it("names the tutor who gave it when there are several", async () => {
      await createFor("From the first", new Date("2099-01-01T00:00:00Z"));
      await useCases.createHomework.execute(toScope(otherTutor), {
        ...assigned,
        title: "From the second",
        studentIds: [FOREIGN],
      });

      expect((await listUnfinished(toScope(leoUser))).items).toMatchObject([
        { title: "From the first", tutorName: tutor.name },
        { title: "From the second", tutorName: otherTutor.name },
      ]);
    });

    it("is hidden from other students and from the student once they are archived or disconnected", async () => {
      await create(assigned);
      expect(await readTitles(toScope(miaUser))).toEqual([]);
      expect(await readTitles(toScope(admin, leoUser))).toEqual(["Essay"]);

      const updateLeo = (changes: Partial<typeof studentTable.$inferInsert>) =>
        database.db.update(studentTable).set(changes).where(eq(studentTable.id, LEO));
      await updateLeo({ archivedAt: new Date() });
      expect(await readTitles()).toEqual([]);
      await updateLeo({ archivedAt: null, disconnectedAt: new Date() });
      expect(await readTitles()).toEqual([]);
    });
  });

  it("filters by student and lesson", async () => {
    await create({ ...assigned, title: "For Leo" });
    await create({ ...assigned, title: "For Mia", studentIds: [MIA] });
    const read = async (filter: { studentId?: string; lessonId?: string }) =>
      (await useCases.listHomework.execute(scope, { view: HomeworkView.Assigned, limit: 20, ...filter })).items.map(
        ({ title }) => title,
      );

    expect(await read({ studentId: MIA })).toEqual(["For Mia"]);
    expect(await read({ lessonId: FOREIGN_LESSON })).toEqual([]);
  });

  it("hides homework from another tutor and shows it to an admin in the tutor's workspace", async () => {
    const id = await create(assigned);

    for (const outsider of [toScope(otherTutor), toScope(admin)]) {
      const attempts = await Promise.allSettled([
        useCases.getHomework.execute(outsider, { id }),
        useCases.updateHomework.execute(outsider, { ...assigned, id, title: "Stolen" }),
        useCases.saveToLibrary.execute(outsider, { id }),
        useCases.deleteHomework.execute(outsider, { id }),
      ]);
      for (const attempt of attempts) {
        expect(attempt).toMatchObject({ status: "rejected", reason: { code: HomeworkErrorCode.NotFound } });
      }
      expect(await listTitles(HomeworkView.Assigned, outsider)).toEqual([]);
    }
    expect(await listTitles(HomeworkView.Assigned, toScope(admin, tutor))).toEqual(["Essay"]);
  });

  async function addFile(ownerId: string, name = "notes.txt"): Promise<string> {
    const id = randomUUID();
    await database.db.insert(fileTable).values({
      id,
      ownerId,
      uploadedBy: ownerId,
      storageKey: `file/${id}`,
      name,
      contentType: "text/plain",
      size: 5,
      status: "ready",
    });
    return id;
  }

  const canOpenFile = (reader: ScopeType, homeworkId: string) =>
    database.db.transaction((tx) => app.modules.homework.fileAccess.homework(reader, homeworkId, tx));

  it("attaches files, copies them to the library and opens them for the tutor and assigned students", async () => {
    const fileId = await addFile(tutor.userId);
    const id = await create({ ...assigned, fileIds: [fileId] });
    const dto = { id: fileId, name: "notes.txt", contentType: "text/plain", size: 5 };

    expect((await get(id)).files).toEqual([dto]);
    expect((await useCases.getMyHomework.execute(toScope(leoUser), { id })).files).toEqual([dto]);
    expect(await canOpenFile(scope, id)).toBe(true);
    expect(await canOpenFile(toScope(leoUser), id)).toBe(true);
    expect(await canOpenFile(toScope(miaUser), id)).toBe(false);
    expect(await canOpenFile(toScope(otherTutor), id)).toBe(false);

    const template = await useCases.saveToLibrary.execute(scope, { id });
    expect((await get(template.id)).files).toEqual([dto]);
    expect(await canOpenFile(toScope(leoUser), template.id)).toBe(false);
  });

  it("hides draft files from the student until the homework is assigned", async () => {
    const fileId = await addFile(tutor.userId);
    const id = await create({ ...draft, fileIds: [fileId] });

    expect(await canOpenFile(scope, id)).toBe(true);
    expect(await canOpenFile(toScope(leoUser), id)).toBe(false);

    await update(id, { ...assigned, fileIds: [fileId] });
    expect(await canOpenFile(toScope(leoUser), id)).toBe(true);
  });

  it("refuses a file the tutor may not attach and saves nothing", async () => {
    const foreign = await addFile(otherTutor.userId);

    await expect(create({ ...assigned, fileIds: [foreign] })).rejects.toMatchObject({ code: FileErrorCode.NotFound });
    expect(await listTitles(HomeworkView.Assigned)).toEqual([]);
  });

  it("closes homework files for a disconnected student", async () => {
    const fileId = await addFile(tutor.userId);
    const id = await create({ ...assigned, fileIds: [fileId] });
    await database.db.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, LEO));

    expect(await canOpenFile(toScope(leoUser), id)).toBe(false);
  });

  it("keeps the lesson and the group when assigned homework also changes its files", async () => {
    const lessonId = randomUUID();
    await database.db.insert(lessonTable).values({
      id: lessonId,
      tutorId: tutor.userId,
      groupId: GROUP,
      startsAt: new Date("2027-02-01T10:00:00Z"),
      endsAt: new Date("2027-02-01T11:00:00Z"),
      format: "uroko",
    });
    const first = await addFile(tutor.userId, "one.txt");
    const second = await addFile(tutor.userId, "two.txt");
    const id = await create({ ...assigned, fileIds: [first] });

    await update(id, {
      ...assigned,
      groupId: GROUP,
      studentIds: [LEO],
      lessonId,
      fileIds: [first, second],
    });

    expect(await get(id)).toMatchObject({
      group: { id: GROUP, name: "A2" },
      lesson: { id: lessonId },
      files: [{ id: first }, { id: second }],
    });
  });

  it("does not show the change note to a student added in the same save", async () => {
    const readNote = async (homeworkId: string, user: ActorType) =>
      (await useCases.getMyHomework.execute(toScope(user), { id: homeworkId })).changedAt;

    const withText = await create(assigned);
    await update(withText, { ...assigned, description: "Three pages", studentIds: [LEO, MIA] });
    expect(await readNote(withText, leoUser)).toBeInstanceOf(Date);
    expect(await readNote(withText, miaUser)).toBeNull();

    const fileId = await addFile(tutor.userId);
    const withFile = await create(assigned);
    await update(withFile, { ...assigned, studentIds: [LEO, MIA], fileIds: [fileId] });
    expect(await readNote(withFile, leoUser)).toBeInstanceOf(Date);
    expect(await readNote(withFile, miaUser)).toBeNull();
  });
});
