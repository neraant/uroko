import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { FileErrorCode } from "@workspace/contract/file/file.error-code";
import { HomeworkErrorCode } from "@workspace/contract/homework/homework.error-code";
import type { CreateHomeworkInputType, SaveReviewInputType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { homeworkReviewTable, homeworkTable } from "@workspace/database/schema/homework.schema";
import { notificationTable } from "@workspace/database/schema/notification.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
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

describe("reviewing homework", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;
  let useCases: ReturnType<typeof createHomeworkUseCases>;
  let id: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db
      .insert(userTable)
      .values([tutor, otherTutor, admin, leoUser, miaUser].map(({ userId, ...user }) => ({ id: userId, ...user })));

    app = createTestApp(db);
    const outbox = createOutboxModule({ db, logger: createLogger("silent"), job: { wake: () => Promise.resolve() } });
    useCases = createHomeworkUseCases({ db, outbox: outbox.api, modules: () => app.modules });
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(notificationTable);
    await db.delete(homeworkTable);
    await db.delete(fileTable);
    await db.delete(studentTable);
    const currency = "EUR";
    await db.insert(studentTable).values([
      { id: LEO, tutorId: tutor.userId, userId: leoUser.userId, name: "Leo Brown", currency },
      { id: MIA, tutorId: tutor.userId, userId: miaUser.userId, name: "Mia Novak", currency },
      { id: NO_ACCOUNT, tutorId: tutor.userId, name: "Sofia", currency },
    ]);
    id = await assign();
  });

  afterAll(async () => {
    await database.drop();
  });

  const assign = async (changes: Partial<CreateHomeworkInputType> = {}) =>
    (await useCases.createHomework.execute(toScope(tutor), { ...assigned, ...changes })).id;
  const submit = (text = "My answer", student = leoUser, homeworkId = id, fileIds: string[] = []) =>
    useCases.submitHomework.execute(toScope(student), { id: homeworkId, text, fileIds });
  const withdraw = () => useCases.withdrawHomework.execute(toScope(leoUser), { id });
  const readAsStudent = (student = leoUser) => useCases.getMyHomework.execute(toScope(student), { id });
  const listQueue = (scope = toScope(tutor), page: { cursor?: string; limit: number } = { limit: 20 }) =>
    useCases.listToReview.execute(scope, page);
  const readNotified = (student = leoUser) =>
    database.db
      .select()
      .from(notificationTable)
      .where(eq(notificationTable.userId, student.userId))
      .then((rows) => rows.filter(({ type }) => type === "homeworkReviewed"));

  async function findWorkId(studentId = LEO): Promise<string> {
    const { works } = await useCases.getHomework.execute(toScope(tutor), { id });
    return works.find((work) => work.studentId === studentId)?.id ?? "";
  }

  const readWork = async (studentId = LEO, scope = toScope(tutor)) =>
    useCases.getWork.execute(scope, { id, workId: await findWorkId(studentId) });
  const start = async (studentId = LEO, scope = toScope(tutor)) =>
    useCases.startReview.execute(scope, { id, workId: await findWorkId(studentId) });

  async function save(changes: Partial<SaveReviewInputType> = {}, studentId = LEO, scope = toScope(tutor)) {
    const { id: workId, versions } = await readWork(studentId);
    await useCases.saveReview.execute(scope, {
      id,
      workId,
      versionId: versions[0]?.id ?? randomUUID(),
      comment: "",
      grade: "",
      fileIds: [],
      verdict: null,
      ...changes,
    });
  }

  async function review(changes: Partial<SaveReviewInputType>, studentId = LEO) {
    await start(studentId);
    await save(changes, studentId);
  }

  async function addFile(uploader: ActorType, name = "notes.pdf"): Promise<string> {
    const fileId = randomUUID();
    await database.db.insert(fileTable).values({
      id: fileId,
      ownerId: uploader.userId,
      uploadedBy: uploader.userId,
      storageKey: `file/${fileId}`,
      name,
      contentType: "application/pdf",
      size: 5,
      status: "ready",
    });
    return fileId;
  }

  async function canOpenReview(scope: ScopeType): Promise<boolean> {
    const [row] = await database.db.select({ id: homeworkReviewTable.id }).from(homeworkReviewTable);
    return database.db.transaction((tx) => app.modules.homework.fileAccess.review(scope, row?.id ?? "", tx));
  }

  describe("the queue", () => {
    it("lists all submitted work of the tutor from the oldest, page by page", async () => {
      const second = await assign({ title: "Dictation" });
      await submit("1", miaUser);
      await submit("2", leoUser, second);
      await submit("3");
      await useCases.markSubmitted.execute(toScope(tutor), { id, workId: await findWorkId(NO_ACCOUNT) });

      const firstPage = await listQueue(toScope(tutor), { limit: 3 });
      expect(firstPage.items.map(({ homework, studentName }) => [homework.title, studentName])).toEqual([
        ["Essay", "Mia Novak"],
        ["Dictation", "Leo Brown"],
        ["Essay", "Leo Brown"],
      ]);
      const secondPage = await listQueue(toScope(tutor), { limit: 3, cursor: firstPage.nextCursor ?? "" });
      expect(secondPage).toMatchObject({ items: [{ studentName: "Sofia" }], nextCursor: null });
    });

    it("keeps work whose review has started and drops it when the review is finished", async () => {
      await submit();
      expect((await listQueue()).items).toMatchObject([{ isReviewStarted: false, isLate: false }]);

      await start();
      expect((await listQueue()).items).toMatchObject([{ isReviewStarted: true }]);

      await save({ verdict: "accepted" });
      expect((await listQueue()).items).toEqual([]);
    });

    it("marks late work and shows returned work again after a new submission", async () => {
      id = await assign({ dueAt: null });
      await submit("First");
      await review({ verdict: "needs_changes", comment: "Add an ending" });
      expect((await listQueue()).items).toEqual([]);

      await useCases.updateHomework.execute(toScope(tutor), { ...assigned, id, dueAt: new Date("2020-01-01") });
      await submit("Second");
      expect((await listQueue()).items).toMatchObject([{ isLate: true, isReviewStarted: false }]);
    });

    it("hides the queue from another tutor and shows it to an admin in the tutor's workspace", async () => {
      await submit();

      expect((await listQueue(toScope(otherTutor))).items).toEqual([]);
      expect((await listQueue(toScope(admin))).items).toEqual([]);
      expect((await listQueue(toScope(admin, tutor))).items).toHaveLength(1);
    });
  });

  describe("starting", () => {
    it("closes withdrawing, and a second start changes nothing", async () => {
      await submit();
      await start();
      await save({ comment: "Half of the comment" });
      await start();

      await expect(withdraw()).rejects.toMatchObject({ code: HomeworkErrorCode.NotWithdrawable });
      expect(await readWork()).toMatchObject({ versions: [{ review: { comment: "Half of the comment" } }] });
    });

    it("lets either the review or the withdrawal win when they arrive together", async () => {
      await submit();
      const workId = await findWorkId();
      const [started, withdrawn] = await Promise.allSettled([
        useCases.startReview.execute(toScope(tutor), { id, workId }),
        withdraw(),
      ]);

      expect([started.status, withdrawn.status].sort()).toEqual(["fulfilled", "rejected"]);
      expect((await readWork()).versions).toHaveLength(started.status === "fulfilled" ? 1 : 0);
    });

    it("refuses work that is not submitted, and never shows its draft", async () => {
      await useCases.saveDraft.execute(toScope(leoUser), { id, text: "Secret draft", fileIds: [] });

      await expect(start()).rejects.toMatchObject({ code: HomeworkErrorCode.NotReviewable });
      const work = await readWork();
      expect(work).toMatchObject({ status: "assigned", versions: [] });
      expect(JSON.stringify(work)).not.toContain("Secret draft");
    });
  });

  describe("an unfinished review", () => {
    it("is kept for the tutor and hidden from the student together with its files", async () => {
      const file = await addFile(tutor);
      await submit();
      await start();
      await save({ comment: "Good start", grade: "B", fileIds: [file] });

      expect(await readWork()).toMatchObject({
        status: "submitted",
        versions: [
          { text: "My answer", review: { comment: "Good start", grade: "B", files: [{ id: file }], verdict: null } },
        ],
      });
      expect(await readAsStudent()).toMatchObject({ status: "submitted", reviewedVersions: [] });
      expect(await canOpenReview(toScope(tutor))).toBe(true);
      expect(await canOpenReview(toScope(leoUser))).toBe(false);
      expect(await readNotified()).toEqual([]);
    });

    it("can't be saved before the review has started", async () => {
      await submit();
      await expect(save({ comment: "Early" })).rejects.toMatchObject({ code: HomeworkErrorCode.NotReviewable });
    });
  });

  describe("finishing", () => {
    it("accepts work with a comment, a grade and files, and notifies the student", async () => {
      const file = await addFile(tutor);
      await submit();
      await review({ verdict: "accepted", comment: "Well done", grade: "9 of 10", fileIds: [file] });

      expect(await readAsStudent()).toMatchObject({
        status: "accepted",
        draft: null,
        canWithdraw: false,
        submission: { text: "My answer" },
        reviewedVersions: [
          { review: { verdict: "accepted", comment: "Well done", grade: "9 of 10", files: [{ id: file }] } },
        ],
      });
      expect(await readNotified()).toMatchObject([
        {
          studentId: LEO,
          data: { homework: { id, title: "Essay", tutorName: "tutor" }, verdict: "accepted", grade: "9 of 10" },
        },
      ]);
      expect(await canOpenReview(toScope(leoUser))).toBe(true);
      for (const outsider of [toScope(miaUser), toScope(otherTutor), toScope(admin)]) {
        expect(await canOpenReview(outsider)).toBe(false);
      }
    });

    it("accepts work without a comment and a grade, but returns it only with a comment", async () => {
      await submit();
      await submit("Mia's answer", miaUser);
      await review({ verdict: "accepted" });

      await expect(review({ verdict: "needs_changes" }, MIA)).rejects.toMatchObject({
        code: HomeworkErrorCode.CommentRequired,
      });
      expect(await readWork(MIA)).toMatchObject({ status: "submitted" });
      expect(await readNotified()).toMatchObject([{ data: { verdict: "accepted", grade: null } }]);
      expect(await readNotified(miaUser)).toEqual([]);
    });

    it("returns work with the last draft and keeps every version with its comment", async () => {
      const photo = await addFile(leoUser, "page.pdf");
      await submit("First", leoUser, id, [photo]);
      await review({ verdict: "needs_changes", comment: "Add an ending" });

      expect(await readAsStudent()).toMatchObject({
        status: "needs_changes",
        draft: { text: "First", files: [{ id: photo }] },
        submission: null,
        reviewedVersions: [{ number: 1, text: "First", review: { comment: "Add an ending" } }],
      });
      expect(await readNotified()).toMatchObject([{ data: { verdict: "needs_changes" } }]);

      await submit("Second");
      expect((await readAsStudent()).reviewedVersions).toHaveLength(1);
      await review({ verdict: "accepted", comment: "Now it is great" });

      const versions = [
        { number: 2, text: "Second", files: [], review: { comment: "Now it is great", verdict: "accepted" } },
        {
          number: 1,
          text: "First",
          files: [{ id: photo }],
          review: { comment: "Add an ending", verdict: "needs_changes" },
        },
      ];
      expect(await readWork()).toMatchObject({ status: "accepted", versions });
      expect(await readAsStudent()).toMatchObject({ status: "accepted", reviewedVersions: versions });
      expect(await readNotified()).toHaveLength(2);
    });

    it("can't be changed or repeated after it is finished", async () => {
      await submit();
      await review({ verdict: "accepted", comment: "Well done" });

      const late = save({ verdict: "needs_changes", comment: "I changed my mind" });
      await expect(late).rejects.toMatchObject({ code: HomeworkErrorCode.NotReviewable });
      await expect(start()).rejects.toMatchObject({ code: HomeworkErrorCode.NotReviewable });
      expect(await readWork()).toMatchObject({ status: "accepted", versions: [{ review: { comment: "Well done" } }] });
    });

    it("finishes once when two verdicts arrive together", async () => {
      await submit();
      await start();
      const results = await Promise.allSettled([
        save({ verdict: "accepted" }),
        save({ verdict: "needs_changes", comment: "Again" }),
      ]);

      expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
      expect(await readNotified()).toHaveLength(1);
    });

    it("does not put a comment about an old version on a new one", async () => {
      await submit("First");
      const oldVersionId = (await readWork()).versions[0]?.id;
      await review({ verdict: "needs_changes", comment: "Again" });
      await submit("Second");
      await start();

      await expect(save({ versionId: oldVersionId, verdict: "accepted" })).rejects.toMatchObject({
        code: HomeworkErrorCode.NotReviewable,
      });
    });

    it("refuses a file of another person and saves nothing", async () => {
      await submit();
      await start();
      const foreign = await addFile(leoUser);

      await expect(save({ verdict: "accepted", comment: "Look", fileIds: [foreign] })).rejects.toMatchObject({
        code: FileErrorCode.NotFound,
      });
      expect(await readWork()).toMatchObject({ status: "submitted", versions: [{ review: { comment: "" } }] });
      expect(await readNotified()).toEqual([]);
    });
  });

  it("reviews work marked by the tutor without a notification, and returned work can be marked again", async () => {
    const mark = async () =>
      useCases.markSubmitted.execute(toScope(tutor), { id, workId: await findWorkId(NO_ACCOUNT) });
    await mark();
    await review({ verdict: "needs_changes", comment: "Redo the second page" }, NO_ACCOUNT);
    await mark();
    await review({ verdict: "accepted", grade: "A" }, NO_ACCOUNT);

    expect(await readWork(NO_ACCOUNT)).toMatchObject({
      status: "accepted",
      versions: [
        { number: 2, isMarkedByTutor: true, text: "", review: { grade: "A" } },
        { number: 1, isMarkedByTutor: true, review: { comment: "Redo the second page" } },
      ],
    });
    const notified = await database.db.select().from(notificationTable);
    expect(notified.filter(({ type }) => type === "homeworkReviewed")).toEqual([]);
  });

  it("does not notify a disconnected student", async () => {
    await submit();
    await database.db.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, LEO));
    await review({ verdict: "accepted" });

    expect(await readWork()).toMatchObject({ status: "accepted" });
    expect(await readNotified()).toEqual([]);
  });

  it("closes the work and the review to another tutor and lets an admin review in the tutor's workspace", async () => {
    await submit();
    for (const outsider of [toScope(otherTutor), toScope(admin)]) {
      const notFound = { code: HomeworkErrorCode.NotFound };
      await expect(readWork(LEO, outsider)).rejects.toMatchObject(notFound);
      await expect(start(LEO, outsider)).rejects.toMatchObject(notFound);
      await expect(save({ verdict: "accepted" }, LEO, outsider)).rejects.toMatchObject(notFound);
    }

    const support = toScope(admin, tutor);
    await start(LEO, support);
    await save({ verdict: "accepted", comment: "Checked by support" }, LEO, support);
    expect(await readWork(LEO, support)).toMatchObject({ status: "accepted" });
  });

  it("shows a student only their own reviews", async () => {
    await submit();
    await submit("Mia's answer", miaUser);
    await review({ verdict: "accepted", comment: "For Leo" });

    expect((await readAsStudent(miaUser)).reviewedVersions).toEqual([]);
  });
});
