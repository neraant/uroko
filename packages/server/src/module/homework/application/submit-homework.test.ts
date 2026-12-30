import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { FileErrorCode } from "@workspace/contract/file/file.error-code";
import { HomeworkErrorCode } from "@workspace/contract/homework/homework.error-code";
import { type CreateHomeworkInputType, HomeworkView } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { homeworkReviewTable, homeworkTable, homeworkVersionTable } from "@workspace/database/schema/homework.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { desc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { createHomeworkUseCases } from "#src/module/homework/homework.api";
import { HomeworkDrizzleRepository } from "#src/module/homework/infrastructure/homework.drizzle.repository";
import type { NotificationApiType } from "#src/module/notification/notification.api";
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

const LEO = randomUUID();
const MIA = randomUUID();
const NO_ACCOUNT = randomUUID();

const assigned: CreateHomeworkInputType = {
  title: "Essay",
  description: "",
  links: [],
  fileIds: [],
  dueAt: new Date("2099-01-10T18:00:00Z"),
  groupId: null,
  studentIds: [LEO, MIA, NO_ACCOUNT],
  lessonId: null,
  isAssigned: true,
};

describe("submitting homework", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;
  let useCases: ReturnType<typeof createHomeworkUseCases>;
  let notified: Parameters<NotificationApiType["notify"]>[1][] = [];
  let id: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db
      .insert(userTable)
      .values([tutor, otherTutor, admin, leoUser, miaUser].map(({ userId, ...user }) => ({ id: userId, ...user })));

    app = createTestApp(db);
    const notify: NotificationApiType["notify"] = async (tx, notification) => {
      notified.push(notification);
      await app.modules.notification.api.notify(tx, notification);
    };
    const outbox = createOutboxModule({ db, logger: createLogger("silent"), job: { wake: () => Promise.resolve() } });
    useCases = createHomeworkUseCases({
      db,
      outbox: outbox.api,
      modules: () => ({ ...app.modules, notification: { api: { notify } } }),
    });
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(homeworkTable);
    await db.delete(fileTable);
    await db.delete(studentTable);
    const currency = "EUR";
    await db.insert(studentTable).values([
      { id: LEO, tutorId: tutor.userId, userId: leoUser.userId, name: "Leo Brown", currency },
      { id: MIA, tutorId: tutor.userId, userId: miaUser.userId, name: "Mia Novak", currency },
      { id: NO_ACCOUNT, tutorId: tutor.userId, name: "Sofia", currency },
    ]);
    id = (await useCases.createHomework.execute(toScope(tutor), assigned)).id;
    notified = [];
  });

  afterAll(async () => {
    await database.drop();
  });

  const read = (reader = toScope(leoUser)) => useCases.getMyHomework.execute(reader, { id });
  const saveDraft = (text: string, fileIds: string[] = [], scope = toScope(leoUser)) =>
    useCases.saveDraft.execute(scope, { id, text, fileIds });
  const submit = (text = "My answer", fileIds: string[] = [], scope = toScope(leoUser)) =>
    useCases.submitHomework.execute(scope, { id, text, fileIds });
  const withdraw = (scope = toScope(leoUser)) => useCases.withdrawHomework.execute(scope, { id });
  const update = (changes: Partial<CreateHomeworkInputType>) =>
    useCases.updateHomework.execute(toScope(tutor), { ...assigned, ...changes, id });
  const changeStudent = (studentId: string, changes: Partial<typeof studentTable.$inferInsert>) =>
    database.db.update(studentTable).set(changes).where(eq(studentTable.id, studentId));

  async function readWork(studentId: string) {
    const { works } = await useCases.getHomework.execute(toScope(tutor), { id });
    const work = works.find((candidate) => candidate.studentId === studentId);
    if (!work) {
      throw new Error("The student has no work");
    }
    return work;
  }

  const mark = async (studentId: string, scope = toScope(tutor)) =>
    useCases.markSubmitted.execute(scope, { id, workId: (await readWork(studentId)).id });
  const undoMark = async (studentId: string, scope = toScope(tutor)) =>
    useCases.undoMark.execute(scope, { id, workId: (await readWork(studentId)).id });

  async function readLatestVersionId(): Promise<string> {
    const [version] = await database.db
      .select({ id: homeworkVersionTable.id })
      .from(homeworkVersionTable)
      .orderBy(desc(homeworkVersionTable.submittedAt));
    return version?.id ?? "";
  }

  async function startReview(): Promise<void> {
    await database.db.insert(homeworkReviewTable).values({ id: randomUUID(), versionId: await readLatestVersionId() });
  }

  async function returnForChanges(studentId: string): Promise<void> {
    await startReview();
    const work = await readWork(studentId);
    await new HomeworkDrizzleRepository(database.db).updateWork({ ...work, status: "needs_changes" });
  }

  async function addFile(uploader: ActorType, name = "photo.jpg"): Promise<string> {
    const fileId = randomUUID();
    await database.db.insert(fileTable).values({
      id: fileId,
      ownerId: uploader.userId,
      uploadedBy: uploader.userId,
      storageKey: `file/${fileId}`,
      name,
      contentType: "image/jpeg",
      size: 5,
      status: "ready",
    });
    return fileId;
  }

  const canOpen = (type: "work" | "version", targetId: string, reader: ScopeType) =>
    database.db.transaction((tx) => app.modules.homework.fileAccess[type](reader, targetId, tx));

  it("keeps a draft with text and files, and the tutor sees no change", async () => {
    const photo = await addFile(leoUser);
    await saveDraft("Half of", [photo]);
    await saveDraft("Half of it", [photo]);

    expect(await read()).toMatchObject({
      status: "assigned",
      draft: { text: "Half of it", files: [{ id: photo, name: "photo.jpg" }] },
      submission: null,
      canWithdraw: false,
    });
    expect(await readWork(LEO)).toMatchObject({ status: "assigned", submittedAt: null });
    expect(notified).toEqual([]);
  });

  it("submits text and files and notifies the tutor", async () => {
    const photo = await addFile(leoUser);
    await submit("My answer", [photo]);

    expect(await read()).toMatchObject({
      status: "submitted",
      isLate: false,
      draft: null,
      submission: { text: "My answer", files: [{ id: photo }], isMarkedByTutor: false },
      canWithdraw: true,
    });
    const work = await readWork(LEO);
    expect(work).toMatchObject({ status: "submitted", isLate: false });
    expect(notified).toMatchObject([
      {
        type: "homeworkSubmitted",
        userId: tutor.userId,
        studentId: LEO,
        data: {
          homework: { id, title: "Essay", tutorName: "tutor" },
          workId: work.id,
          studentName: "Leo Brown",
          isLate: false,
        },
      },
    ]);
  });

  it("accepts text alone or files alone and refuses empty work", async () => {
    await expect(submit("")).rejects.toMatchObject({ code: HomeworkErrorCode.EmptyWork });
    expect(await readWork(LEO)).toMatchObject({ status: "assigned" });

    await submit("", [await addFile(leoUser)]);
    await submit("Text", [], toScope(miaUser));

    expect(await read()).toMatchObject({ submission: { text: "", files: [{}], isMarkedByTutor: false } });
    expect(await read(toScope(miaUser))).toMatchObject({ submission: { text: "Text", files: [] } });
  });

  it("accepts work after the due date and marks it as late", async () => {
    await update({ dueAt: new Date("2020-01-01T00:00:00Z") });
    await submit();

    expect(await read()).toMatchObject({ status: "submitted", isLate: true });
    expect(notified).toMatchObject([{ data: { isLate: true } }]);
  });

  it("does not change submitted work without withdrawing it", async () => {
    await submit("First");

    await expect(saveDraft("Second")).rejects.toMatchObject({ code: HomeworkErrorCode.NotEditable });
    await expect(submit("Second")).rejects.toMatchObject({ code: HomeworkErrorCode.NotEditable });

    expect(await read()).toMatchObject({ submission: { text: "First" } });
  });

  it("submits once when two requests arrive together", async () => {
    const results = await Promise.allSettled([submit("One"), submit("Two"), submit("Three")]);

    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    expect(notified).toHaveLength(1);
  });

  it("does not lose a submission when the tutor removes the student at the same time", async () => {
    const [submission, removal] = await Promise.allSettled([submit(), update({ studentIds: [MIA] })]);

    expect([submission.status, removal.status].sort()).toEqual(["fulfilled", "rejected"]);
    const { works } = await useCases.getHomework.execute(toScope(tutor), { id });
    expect(works.some(({ studentId }) => studentId === LEO)).toBe(submission.status === "fulfilled");
  });

  it("gives withdrawn work back as a draft, and it can be submitted again", async () => {
    const photo = await addFile(leoUser);
    await submit("First", [photo]);
    await withdraw();

    expect(await read()).toMatchObject({
      status: "assigned",
      submittedAt: null,
      draft: { text: "First", files: [{ id: photo }] },
      submission: null,
      canWithdraw: false,
    });
    expect(await readWork(LEO)).toMatchObject({ status: "assigned", submittedAt: null });

    await submit("Second", [photo]);
    expect(await read()).toMatchObject({ status: "submitted", submission: { text: "Second", files: [{ id: photo }] } });
    expect(new Set(notified.map(({ uniqueKey }) => uniqueKey)).size).toBe(2);
  });

  it("does not withdraw work once its review has started", async () => {
    await submit();
    await startReview();

    expect(await read()).toMatchObject({ canWithdraw: false });
    await expect(withdraw()).rejects.toMatchObject({ code: HomeworkErrorCode.NotWithdrawable });
    expect(await read()).toMatchObject({ status: "submitted", submission: { text: "My answer" } });
  });

  it("does not withdraw work that was not submitted", async () => {
    await expect(withdraw()).rejects.toMatchObject({ code: HomeworkErrorCode.NotWithdrawable });
  });

  it("submits a new version after the work was returned, and withdrawing it keeps the reviewed one", async () => {
    await submit("First");
    await returnForChanges(LEO);
    const reviewed = await read();
    expect(reviewed).toMatchObject({ status: "needs_changes", draft: { text: "First" } });

    await submit("Second");
    expect(await read()).toMatchObject({ status: "submitted", submission: { text: "Second" }, canWithdraw: true });

    await withdraw();
    expect(await read()).toMatchObject({
      status: "needs_changes",
      submittedAt: reviewed.submittedAt,
      draft: { text: "Second" },
    });
  });

  it("does not show one student's work and files to another student", async () => {
    const draftFile = await addFile(miaUser);
    await saveDraft("Mia's draft", [draftFile], toScope(miaUser));
    await submit("Leo's answer", [await addFile(leoUser)]);

    expect(await read(toScope(miaUser))).toMatchObject({ draft: { text: "Mia's draft" }, submission: null });
    expect(await read()).toMatchObject({ submission: { text: "Leo's answer" } });
    await expect(saveDraft("Stolen", [draftFile], toScope(tutor))).rejects.toMatchObject({
      code: HomeworkErrorCode.NotFound,
    });

    const versionId = await readLatestVersionId();
    expect(await canOpen("version", versionId, toScope(leoUser))).toBe(true);
    expect(await canOpen("version", versionId, toScope(tutor))).toBe(true);
    expect(await canOpen("version", versionId, toScope(admin, tutor))).toBe(true);
    for (const outsider of [toScope(miaUser), toScope(otherTutor), toScope(admin)]) {
      expect(await canOpen("version", versionId, outsider)).toBe(false);
    }
  });

  it("opens the files of a draft only for its student", async () => {
    await saveDraft("", [await addFile(leoUser)]);
    const { id: workId } = await readWork(LEO);

    expect(await canOpen("work", workId, toScope(leoUser))).toBe(true);
    for (const outsider of [toScope(tutor), toScope(miaUser), toScope(otherTutor)]) {
      expect(await canOpen("work", workId, outsider)).toBe(false);
    }
  });

  it("refuses another student's file and saves nothing", async () => {
    const foreign = await addFile(miaUser);

    await expect(submit("My answer", [foreign])).rejects.toMatchObject({ code: FileErrorCode.NotFound });

    expect(await read()).toMatchObject({ status: "assigned", draft: { text: "", files: [] } });
    expect(notified).toEqual([]);
  });

  it("lets an archived student only read, and closes the work for a disconnected one", async () => {
    await submit();
    await changeStudent(LEO, { archivedAt: new Date() });
    await changeStudent(MIA, { archivedAt: new Date() });

    expect(await read()).toMatchObject({ submission: { text: "My answer" }, canWithdraw: false });
    expect(await read(toScope(miaUser))).toMatchObject({ draft: null, submission: null });
    await expect(withdraw()).rejects.toMatchObject({ code: HomeworkErrorCode.ReadOnly });
    await expect(submit("Late", [], toScope(miaUser))).rejects.toMatchObject({ code: HomeworkErrorCode.ReadOnly });

    await changeStudent(LEO, { disconnectedAt: new Date() });
    await expect(withdraw()).rejects.toMatchObject({ code: HomeworkErrorCode.NotFound });
    expect(await canOpen("version", await readLatestVersionId(), toScope(leoUser))).toBe(false);
  });

  it("lets an admin submit in the student's workspace", async () => {
    await submit("Typed by support", [], toScope(admin, leoUser));

    expect(await read()).toMatchObject({ status: "submitted", submission: { text: "Typed by support" } });
  });

  describe("marking work as submitted by the tutor", () => {
    it("marks the work of a student without an account, without a notification, and undoes the mark", async () => {
      expect(await readWork(NO_ACCOUNT)).toMatchObject({ canMarkSubmitted: true, canUndoMark: false });

      await mark(NO_ACCOUNT);
      expect(await readWork(NO_ACCOUNT)).toMatchObject({
        status: "submitted",
        canMarkSubmitted: false,
        canUndoMark: true,
      });
      expect(notified).toEqual([]);
      await expect(mark(NO_ACCOUNT)).rejects.toMatchObject({ code: HomeworkErrorCode.NotEditable });

      await undoMark(NO_ACCOUNT);
      expect(await readWork(NO_ACCOUNT)).toMatchObject({
        status: "assigned",
        submittedAt: null,
        canMarkSubmitted: true,
        canUndoMark: false,
      });
    });

    it("refuses to mark the work of a student who can submit it themselves", async () => {
      expect(await readWork(LEO)).toMatchObject({ canMarkSubmitted: false });
      await expect(mark(LEO)).rejects.toMatchObject({ code: HomeworkErrorCode.SubmittedByStudent });
    });

    it("marks the work of a disconnected student but never takes back what a student submitted", async () => {
      await submit();
      await changeStudent(LEO, { disconnectedAt: new Date() });
      await changeStudent(MIA, { disconnectedAt: new Date() });

      await mark(MIA);

      expect(await readWork(MIA)).toMatchObject({ status: "submitted", canUndoMark: true });
      expect(await readWork(LEO)).toMatchObject({ status: "submitted", canUndoMark: false });
      await expect(undoMark(LEO)).rejects.toMatchObject({ code: HomeworkErrorCode.NotWithdrawable });
    });

    it("does not undo a mark once the review has started", async () => {
      await mark(NO_ACCOUNT);
      await startReview();

      expect(await readWork(NO_ACCOUNT)).toMatchObject({ canUndoMark: false });
      await expect(undoMark(NO_ACCOUNT)).rejects.toMatchObject({ code: HomeworkErrorCode.NotWithdrawable });
    });

    it("shows a student who connects later that the tutor marked the work", async () => {
      await mark(NO_ACCOUNT);
      await changeStudent(MIA, { userId: null });
      await changeStudent(NO_ACCOUNT, { userId: miaUser.userId });

      expect(await read(toScope(miaUser))).toMatchObject({
        status: "submitted",
        submission: { text: "", files: [], isMarkedByTutor: true },
      });
    });

    it("hides the work from another tutor and lets an admin mark it in the tutor's workspace", async () => {
      for (const outsider of [toScope(otherTutor), toScope(admin)]) {
        await expect(mark(NO_ACCOUNT, outsider)).rejects.toMatchObject({ code: HomeworkErrorCode.NotFound });
        await expect(undoMark(NO_ACCOUNT, outsider)).rejects.toMatchObject({ code: HomeworkErrorCode.NotFound });
      }

      await mark(NO_ACCOUNT, toScope(admin, tutor));
      expect(await readWork(NO_ACCOUNT)).toMatchObject({ status: "submitted" });
    });

    it("does not offer to mark work in a draft", async () => {
      const draft = await useCases.createHomework.execute(toScope(tutor), { ...assigned, isAssigned: false });
      const { items } = await useCases.listHomework.execute(toScope(tutor), { view: HomeworkView.Draft, limit: 20 });

      expect(items.flatMap(({ works }) => works).some(({ canMarkSubmitted }) => canMarkSubmitted)).toBe(false);
      await expect(
        useCases.markSubmitted.execute(toScope(tutor), { id: draft.id, workId: items[0]?.works[0]?.id ?? "" }),
      ).rejects.toMatchObject({ code: HomeworkErrorCode.NotFound });
    });
  });
});
