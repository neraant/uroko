import { randomUUID } from "node:crypto";
import { createRouterClient } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { BoardErrorCode } from "@workspace/contract/board/board.error-code";
import { BoardKind, getBoardChannel } from "@workspace/contract/board/board.schema";
import {
  BOARD_RIGHTS_CHANGED_EVENT,
  getLessonChannel,
  LESSON_BOARDS_CHANGED_EVENT,
} from "@workspace/contract/board/lesson-board.schema";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { StudentErrorCode } from "@workspace/contract/student/student.error-code";
import { userTable } from "@workspace/database/schema/auth.schema";
import { boardTable } from "@workspace/database/schema/board.schema";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Doc, encodeStateAsUpdate } from "yjs";
import { createTestApp } from "#src/app/app.testing";
import { createLogger } from "#src/shared/log/app.logger";
import { toAccessChannel } from "#src/shared/realtime/channel.access";

const HOUR_MS = 3_600_000;

const createUser = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: userId,
  role,
});
const tutor = createUser("tutor", UserRole.Tutor);
const otherTutor = createUser("other-tutor", UserRole.Tutor);
const mia = createUser("mia", UserRole.Student);
const leo = createUser("leo", UserRole.Student);
const stranger = createUser("stranger", UserRole.Student);
const admin = createUser("admin", UserRole.Admin);

const withCode = (code: string) => ({ data: { code } });
const boardNotFound = withCode(BoardErrorCode.NotFound);
const lessonNotFound = withCode(LessonErrorCode.NotFound);
const drawingForbidden = withCode(BoardErrorCode.DrawingForbidden);

function createChange(): string {
  const document = new Doc();
  document.getMap("elements").set(randomUUID(), "line");
  return Buffer.from(encodeStateAsUpdate(document)).toString("base64");
}

describe("boards in a lesson", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;
  let boards: ReturnType<typeof boardsAs>;
  let published: string[];
  let miaId: string;
  let leoId: string;
  let groupId: string;
  let lessonId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = createTestApp(database.db, {
      realtime: {
        publish: (channel, { type }) => {
          published.push(`${channel} ${type}`);
          return Promise.resolve();
        },
        subscribe: () => Promise.resolve({ unsubscribe: () => Promise.resolve() }),
      },
    });
    boards = boardsAs(tutor);
    await database.db
      .insert(userTable)
      .values([tutor, otherTutor, mia, leo, stranger, admin].map(({ userId, ...user }) => ({ id: userId, ...user })));
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(boardTable);
    await db.delete(chargeTable);
    await db.delete(lessonTable);
    await db.delete(groupTable);
    await db.delete(studentTable);
    [miaId, leoId, groupId] = [randomUUID(), randomUUID(), randomUUID()];
    await db.insert(studentTable).values([
      { id: miaId, tutorId: tutor.userId, userId: mia.userId, name: "Mia", currency: "EUR" },
      { id: leoId, tutorId: tutor.userId, userId: leo.userId, name: "Leo", currency: "EUR" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: groupId, tutorId: tutor.userId, name: "A2", lessonPrice: 0, currency: "EUR" });
    await db.insert(groupMemberTable).values([miaId, leoId].map((studentId) => ({ groupId, studentId })));
    lessonId = await createLesson();
    published = [];
  });

  afterAll(async () => {
    await database.drop();
  });

  const boardsAs = (actor: ActorType, workspace = actor) =>
    createRouterClient(app.modules.board.router, {
      context: {
        headers: new Headers(),
        logger: createLogger("silent"),
        openScope: () => Promise.resolve({ actor, workspace }),
      },
    });

  async function createLesson(): Promise<string> {
    const id = randomUUID();
    const startsAt = new Date(Date.now() - 2 * HOUR_MS);
    await database.db.insert(lessonTable).values({
      id,
      tutorId: tutor.userId,
      groupId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + HOUR_MS),
      format: "uroko",
    });
    await database.db
      .insert(lessonParticipantTable)
      .values([miaId, leoId].map((studentId) => ({ lessonId: id, studentId, price: 0, currency: "EUR" as const })));
    return id;
  }

  async function createOpenBoard(name = "Fractions"): Promise<string> {
    const { id } = await boards.create({ name, lessonId });
    await boards.updateInLesson({ id, lessonId, isOpenToStudents: true });
    return id;
  }

  const draw = (actor: ActorType, id: string) => boardsAs(actor).save({ id, change: createChange() });
  const listNames = async (actor: ActorType) =>
    (await boardsAs(actor).listInLesson({ lessonId })).boards.map(({ name }) => name);
  const completeLesson = () => app.lessonsAs(tutor).correctStatus({ id: lessonId, status: "completed" });

  it("keeps several boards in a lesson, and a student sees only the ones the tutor has opened", async () => {
    const prepared = await boards.create({ name: "Prepared" });
    await boards.attach({ id: prepared.id, lessonId });
    await boards.attach({ id: prepared.id, lessonId });
    await boards.create({ name: "Made in the call", lessonId });

    expect(await listNames(tutor)).toEqual(["Prepared", "Made in the call"]);
    expect(await listNames(mia)).toEqual([]);
    await expect(boardsAs(mia).get({ id: prepared.id })).rejects.toMatchObject(boardNotFound);

    await boards.updateInLesson({ id: prepared.id, lessonId, isOpenToStudents: true });
    expect(await listNames(mia)).toEqual(["Prepared"]);
    expect(await boardsAs(mia).get({ id: prepared.id })).toMatchObject({ canDraw: true, isTutor: false });
    await draw(mia, prepared.id);

    await boards.updateInLesson({ id: prepared.id, lessonId, isOpenToStudents: false });
    expect(await listNames(mia)).toEqual([]);
    await expect(draw(mia, prepared.id)).rejects.toMatchObject(boardNotFound);
  });

  it("attaches a template only as a copy", async () => {
    const source = await boards.create({ name: "Source" });
    const template = await boards.copy({ id: source.id, name: "Template", kind: BoardKind.Template });
    const notAttachable = withCode(BoardErrorCode.TemplateNotAttachable);

    await expect(boards.attach({ id: template.id, lessonId })).rejects.toMatchObject(notAttachable);
    await expect(
      boards.copy({ id: source.id, name: "Second template", kind: BoardKind.Template, lessonId }),
    ).rejects.toMatchObject(notAttachable);

    const copy = await boards.copy({ id: template.id, name: "Monday", kind: BoardKind.Board, lessonId });
    expect(await boards.listInLesson({ lessonId })).toMatchObject({ boards: [{ id: copy.id, name: "Monday" }] });
    expect((await boards.list({ kind: BoardKind.Template })).items).toHaveLength(1);
  });

  it("stops everyone at once, replaces the exceptions and lets one student draw", async () => {
    const id = await createOpenBoard();
    await draw(mia, id);
    await draw(leo, id);

    await boards.setStudentDrawing({ id, studentId: leoId, canDraw: false });
    await expect(draw(leo, id)).rejects.toMatchObject(drawingForbidden);
    await draw(mia, id);
    expect(await boards.getDrawing({ id })).toEqual({
      isEnabled: true,
      students: [
        { id: leoId, name: "Leo", canDraw: false },
        { id: miaId, name: "Mia", canDraw: true },
      ],
    });

    await boards.setStudentDrawing({ id, studentId: miaId, canDraw: true });
    await boards.setDrawing({ id, isEnabled: false });
    await expect(draw(mia, id)).rejects.toMatchObject(drawingForbidden);
    await expect(draw(leo, id)).rejects.toMatchObject(drawingForbidden);
    await draw(tutor, id);

    await boards.setStudentDrawing({ id, studentId: leoId, canDraw: true });
    await draw(leo, id);
    await expect(draw(mia, id)).rejects.toMatchObject(drawingForbidden);
  });

  it("is view only as soon as the lesson is over, until the tutor allows drawing again", async () => {
    const id = await createOpenBoard();
    await draw(mia, id);
    published = [];

    await completeLesson();
    expect(published).toContain(`${getBoardChannel(id)} ${BOARD_RIGHTS_CHANGED_EVENT}`);
    expect(await boardsAs(mia).get({ id })).toMatchObject({ canDraw: false });
    await expect(draw(mia, id)).rejects.toMatchObject(drawingForbidden);
    expect(await boardsAs(mia).listInLesson({ lessonId })).toMatchObject({ isLessonOver: true, boards: [{ id }] });

    await boards.updateInLesson({ id, lessonId, isDrawableAfterLesson: true });
    await draw(mia, id);
  });

  it("closes the boards of past lessons to a student removed from the group", async () => {
    const id = await createOpenBoard();
    await completeLesson();
    await database.db.delete(groupMemberTable).where(eq(groupMemberTable.studentId, leoId));

    await expect(boardsAs(leo).listInLesson({ lessonId })).rejects.toMatchObject(lessonNotFound);
    await expect(boardsAs(leo).get({ id })).rejects.toMatchObject(boardNotFound);
    expect((await boards.getDrawing({ id })).students.map(({ name }) => name)).toEqual(["Mia"]);
    expect(await listNames(mia)).toEqual(["Fractions"]);
  });

  it("tells open pages about opening, drawing rights, detaching and deleting", async () => {
    const { id } = await boards.create({ name: "Fractions", lessonId });
    const [rights, list, miaAccess, leoAccess] = [
      `${getBoardChannel(id)} ${BOARD_RIGHTS_CHANGED_EVENT}`,
      `${getLessonChannel(lessonId)} ${LESSON_BOARDS_CHANGED_EVENT}`,
      `${toAccessChannel(mia.userId)} access.changed`,
      `${toAccessChannel(leo.userId)} access.changed`,
    ];
    const everything = [rights, list, miaAccess, leoAccess].sort();
    async function listPublished(change: () => Promise<unknown>): Promise<string[]> {
      published = [];
      await change();
      return published.sort();
    }

    expect(await listPublished(() => boards.updateInLesson({ id, lessonId, isOpenToStudents: true }))).toEqual(
      everything,
    );
    expect(await listPublished(() => boards.setDrawing({ id, isEnabled: false }))).toContain(rights);
    expect(await listPublished(() => boards.detach({ id, lessonId }))).toEqual(everything);
    expect(await boards.get({ id })).toMatchObject({ name: "Fractions" });

    await boards.attach({ id, lessonId });
    expect((await boards.list({ kind: BoardKind.Board })).items).toMatchObject([{ id, lessonCount: 1 }]);
    expect(await listPublished(() => boards.delete({ id }))).toEqual(everything);
    expect(await listNames(tutor)).toEqual([]);
  });

  it("lets only the tutor of the lesson and an admin in the tutor's workspace change it", async () => {
    const id = await createOpenBoard();
    const other = boardsAs(otherTutor);
    const foreign = await other.create({ name: "Foreign" });

    await expect(other.listInLesson({ lessonId })).rejects.toMatchObject(lessonNotFound);
    await expect(boardsAs(stranger).listInLesson({ lessonId })).rejects.toMatchObject(lessonNotFound);
    await expect(other.attach({ id: foreign.id, lessonId })).rejects.toMatchObject(lessonNotFound);
    await expect(other.create({ name: "Mine", lessonId })).rejects.toMatchObject(lessonNotFound);
    await expect(other.copy({ id: foreign.id, name: "Mine", kind: BoardKind.Board, lessonId })).rejects.toMatchObject(
      lessonNotFound,
    );
    await expect(other.updateInLesson({ id, lessonId, isOpenToStudents: false })).rejects.toMatchObject(lessonNotFound);
    await expect(other.detach({ id, lessonId })).rejects.toMatchObject(lessonNotFound);
    await expect(other.getDrawing({ id })).rejects.toMatchObject(boardNotFound);
    await expect(other.setDrawing({ id, isEnabled: false })).rejects.toMatchObject(boardNotFound);
    const foreignStudent = withCode(StudentErrorCode.NotFound);
    await expect(other.setStudentDrawing({ id: foreign.id, studentId: miaId, canDraw: true })).rejects.toMatchObject(
      foreignStudent,
    );
    await expect(boards.attach({ id: foreign.id, lessonId })).rejects.toMatchObject(boardNotFound);
    expect((await other.list({ kind: BoardKind.Board })).items).toHaveLength(1);

    const student = boardsAs(mia);
    const forbidden = { code: "FORBIDDEN" };
    await expect(student.attach({ id, lessonId })).rejects.toMatchObject(forbidden);
    await expect(student.updateInLesson({ id, lessonId, isDrawableAfterLesson: true })).rejects.toMatchObject(
      forbidden,
    );
    await expect(student.detach({ id, lessonId })).rejects.toMatchObject(forbidden);
    await expect(student.getDrawing({ id })).rejects.toMatchObject(forbidden);
    await expect(student.setDrawing({ id, isEnabled: true })).rejects.toMatchObject(forbidden);
    await expect(student.setStudentDrawing({ id, studentId: miaId, canDraw: true })).rejects.toMatchObject(forbidden);

    await boardsAs(admin, tutor).setDrawing({ id, isEnabled: false });
    expect(await boards.listInLesson({ lessonId })).toMatchObject({ boards: [{ id, isDrawingEnabled: false }] });
  });
});
