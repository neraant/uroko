import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { HomeworkErrorCode } from "@workspace/contract/homework/homework.error-code";
import {
  type CreateHomeworkInputType,
  HomeworkView,
  type HomeworkViewType,
} from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { homeworkTable, homeworkWorkTable } from "@workspace/database/schema/homework.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createAuthModule } from "#src/module/auth/auth.api";
import { createGroupModule } from "#src/module/group/group.api";
import { createHomeworkUseCases } from "#src/module/homework/homework.api";
import { createLessonModule } from "#src/module/lesson/lesson.api";
import { createNotificationModule, type NotificationApiType } from "#src/module/notification/notification.api";
import { createOutboxModule } from "#src/module/outbox/outbox.api";
import { createStudentModule } from "#src/module/student/student.api";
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
  dueAt: new Date("2099-01-10T18:00:00Z"),
  groupId: null,
  studentIds: [LEO],
  lessonId: null,
  isAssigned: false,
};
const assigned = { ...draft, isAssigned: true };

describe("homework", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let useCases: ReturnType<typeof createHomeworkUseCases>;
  let notified: { userId: string; studentId: string | null }[];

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

    const logger = createLogger("silent");
    const notification = createNotificationModule();
    const notify: NotificationApiType["notify"] = async (tx, newNotification) => {
      notified.push({ userId: newNotification.userId, studentId: newNotification.studentId });
      await notification.api.notify(tx, newNotification);
    };
    const auth = createAuthModule({
      db,
      logger,
      config: { secret: "s".repeat(32), baseUrl: "http://localhost", trustedOrigins: [], rateLimit: false },
    });
    const student = createStudentModule({ db });
    const group = createGroupModule({ db, modules: () => ({ student }) });
    const lesson = createLessonModule({ db, modules: () => ({ student, group }) });
    const outbox = createOutboxModule({ db, logger, job: { wake: () => Promise.resolve() } });
    useCases = createHomeworkUseCases({
      db,
      outbox: outbox.api,
      modules: () => ({ auth, student, group, lesson, notification: { api: { notify } } }),
    });
  });

  beforeEach(async () => {
    const { db } = database;
    notified = [];
    await db.delete(homeworkTable);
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

  async function submit(homeworkId: string, studentId: string, submittedAt = new Date()): Promise<void> {
    await database.db
      .update(homeworkWorkTable)
      .set({ status: "submitted", submittedAt })
      .where(and(eq(homeworkWorkTable.homeworkId, homeworkId), eq(homeworkWorkTable.studentId, studentId)));
  }

  it("hides a draft from its student until it is assigned, then notifies them once", async () => {
    const id = await create(draft);
    expect(await listMine(leoUser)).toEqual([]);
    await expect(useCases.getMyHomework.execute(toScope(leoUser), { id })).rejects.toMatchObject({
      code: HomeworkErrorCode.NotFound,
    });
    expect(notified).toEqual([]);

    await update(id, assigned);
    await update(id, assigned);

    expect(await listMine(leoUser)).toMatchObject([{ id, status: "assigned", tutorName: "tutor", isLate: false }]);
    expect(notified).toEqual([{ userId: leoUser.userId, studentId: LEO }]);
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
    expect(notified).toEqual([]);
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
    expect(notified).toEqual([]);
  });

  it("adds a student to assigned homework and removes one who has not submitted", async () => {
    const id = await create(assigned);

    await update(id, { ...assigned, studentIds: [LEO, MIA] });
    expect(notified.map(({ studentId }) => studentId)).toEqual([LEO, MIA]);

    await update(id, { ...assigned, studentIds: [MIA] });
    expect(await readStudentIds(id)).toEqual([MIA]);

    await submit(id, MIA);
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
    await submit(id, LEO, new Date("2099-01-11T00:00:00Z"));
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
    await submit(submitted, LEO);

    await useCases.deleteHomework.execute(scope, { id: untouched });
    await expect(useCases.deleteHomework.execute(scope, { id: submitted })).rejects.toMatchObject({
      code: HomeworkErrorCode.HasSubmissions,
    });

    expect((await listMine(leoUser)).map(({ id }) => id)).toEqual([submitted]);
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
});
