import { randomUUID } from "node:crypto";
import { createRouterClient } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { BoardErrorCode } from "@workspace/contract/board/board.error-code";
import { BoardKind, type BoardKindType } from "@workspace/contract/board/board.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { boardTable, boardUpdateTable } from "@workspace/database/schema/board.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { homeworkTable, homeworkWorkTable } from "@workspace/database/schema/homework.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { applyUpdate, Doc, encodeStateAsUpdate } from "yjs";
import { createTestApp } from "#src/app/app.testing";
import { createLogger } from "#src/shared/log/app.logger";

const createUser = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: userId,
  role,
});
const tutor = createUser("tutor", UserRole.Tutor);
const otherTutor = createUser("other-tutor", UserRole.Tutor);
const mia = createUser("mia", UserRole.Student);
const admin = createUser("admin", UserRole.Admin);

const toChange = (document: Doc) => Buffer.from(encodeStateAsUpdate(document)).toString("base64");

function draw(key: string): string {
  const document = new Doc();
  document.getMap("elements").set(key, "line");
  return toChange(document);
}

describe("board library", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let modules: ReturnType<typeof createTestApp>["modules"];
  let boards: ReturnType<typeof boardsAs>;

  beforeAll(async () => {
    database = await createTestDatabase();
    ({ modules } = createTestApp(database.db));
    boards = boardsAs(tutor);
    await database.db
      .insert(userTable)
      .values([tutor, otherTutor, mia, admin].map(({ userId, ...user }) => ({ id: userId, ...user })));
  });

  beforeEach(async () => {
    await database.db.delete(boardTable);
    await database.db.delete(fileTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  const boardsAs = (actor: ActorType, workspace = actor) =>
    createRouterClient(modules.board.router, {
      context: {
        headers: new Headers(),
        logger: createLogger("silent"),
        openScope: () => Promise.resolve({ actor, workspace }),
      },
    });

  async function listNames(kind: BoardKindType, client = boards): Promise<string[]> {
    return (await client.list({ kind })).items.map(({ name }) => name);
  }

  async function readKeys(id: string): Promise<string[]> {
    const document = new Doc();
    for await (const { part } of await boards.read({ id })) {
      applyUpdate(document, Buffer.from(part, "base64"));
    }
    return [...document.getMap("elements").keys()].sort();
  }

  async function addImage(boardId: string): Promise<string> {
    const id = randomUUID();
    await database.db.insert(fileTable).values({
      id,
      ownerId: tutor.userId,
      uploadedBy: tutor.userId,
      storageKey: `file/${id}`,
      name: "photo.png",
      contentType: "image/png",
      size: 5,
      status: "ready",
    });
    await boards.addImage({ id: boardId, fileId: id });
    return id;
  }

  const readImages = (id: string) =>
    database.db.transaction(async (tx) => {
      const files = await modules.file.api.bindTo(tx).listFiles("board", [id]);
      return files.get(id)?.map((file) => file.id);
    });

  async function setTimes(id: string, updatedAt: string, changedAt?: string): Promise<void> {
    await database.db
      .update(boardTable)
      .set({ updatedAt: new Date(updatedAt) })
      .where(eq(boardTable.id, id));
    if (changedAt) {
      await database.db
        .update(boardUpdateTable)
        .set({ createdAt: new Date(changedAt) })
        .where(eq(boardUpdateTable.boardId, id));
    }
  }

  it("puts the last changed board first, also when the change is still in the log, and pages through all", async () => {
    const [drawn, fresh, old] = [
      await boards.create({ name: "Drawn" }),
      await boards.create({ name: "Fresh" }),
      await boards.create({ name: "Old" }),
    ];
    await boards.save({ id: drawn.id, change: draw("line") });
    await setTimes(drawn.id, "2026-01-01T10:00:00Z", "2026-01-04T10:00:00Z");
    await setTimes(fresh.id, "2026-01-03T10:00:00Z");
    await setTimes(old.id, "2026-01-02T10:00:00Z");

    const first = await boards.list({ kind: BoardKind.Board, limit: 2 });
    const second = await boards.list({ kind: BoardKind.Board, limit: 2, cursor: first.nextCursor ?? "" });

    expect(first.items).toEqual([
      {
        id: drawn.id,
        kind: BoardKind.Board,
        name: "Drawn",
        changedAt: new Date("2026-01-04T10:00:00Z"),
        lessonCount: 0,
      },
      {
        id: fresh.id,
        kind: BoardKind.Board,
        name: "Fresh",
        changedAt: new Date("2026-01-03T10:00:00Z"),
        lessonCount: 0,
      },
    ]);
    expect(second.items.map(({ name }) => name)).toEqual(["Old"]);
    expect(second.nextCursor).toBeNull();
  });

  it("copies the compacted and the new content with its images, and later changes stay apart", async () => {
    const source = await boards.create({ name: "Fractions" });
    for (let index = 0; index <= 200; index++) {
      await boards.save({ id: source.id, change: draw(`compacted-${index}`) });
    }
    await boards.save({ id: source.id, change: draw("new") });
    const image = await addImage(source.id);
    const content = await readKeys(source.id);

    const copy = await boards.copy({ id: source.id, name: "Fractions 2", kind: BoardKind.Board });
    await boards.save({ id: source.id, change: draw("only-in-source") });
    await boards.save({ id: copy.id, change: draw("only-in-copy") });

    expect(content).toHaveLength(202);
    expect(await readKeys(copy.id)).toEqual([...content, "only-in-copy"].sort());
    expect(await readKeys(source.id)).toEqual([...content, "only-in-source"].sort());
    expect(await readImages(copy.id)).toEqual([image]);

    await boards.delete({ id: source.id });
    expect(await readImages(copy.id)).toEqual([image]);
    expect(await readKeys(copy.id)).toContain("new");
  });

  it("keeps a template unchanged when a board is made from it and drawn on", async () => {
    const source = await boards.create({ name: "Fractions" });
    await boards.save({ id: source.id, change: draw("line") });

    const template = await boards.copy({ id: source.id, name: "Fractions template", kind: BoardKind.Template });
    const lesson = await boards.copy({ id: template.id, name: "Monday", kind: BoardKind.Board });
    await boards.save({ id: lesson.id, change: draw("answer") });

    expect(await readKeys(template.id)).toEqual(["line"]);
    expect(await readKeys(lesson.id)).toEqual(["answer", "line"]);
    expect(await boards.get({ id: template.id })).toMatchObject({ kind: BoardKind.Template });
    expect(await listNames(BoardKind.Template)).toEqual(["Fractions template"]);
    expect((await listNames(BoardKind.Board)).sort()).toEqual(["Fractions", "Monday"]);
  });

  it("copies an empty board", async () => {
    const source = await boards.create({ name: "Empty" });

    const copy = await boards.copy({ id: source.id, name: "Empty 2", kind: BoardKind.Board });
    await boards.save({ id: copy.id, change: draw("line") });

    expect(await readKeys(copy.id)).toEqual(["line"]);
    expect(await readKeys(source.id)).toEqual([]);
  });

  it("renames and deletes, and a deleted board accepts no more changes", async () => {
    const { id } = await boards.create({ name: "Draft" });
    await boards.save({ id, change: draw("line") });

    await boards.rename({ id, name: "Fractions" });
    expect(await boards.get({ id })).toMatchObject({ name: "Fractions" });

    await boards.delete({ id });
    const notFound = { data: { code: BoardErrorCode.NotFound } };
    await expect(boards.get({ id })).rejects.toMatchObject(notFound);
    await expect(boards.save({ id, change: draw("late") })).rejects.toMatchObject(notFound);
    await expect(boards.delete({ id })).rejects.toMatchObject(notFound);
    expect(await listNames(BoardKind.Board)).toEqual([]);
  });

  it("hides the library from another tutor and from a student, and opens it to an admin", async () => {
    const { id } = await boards.create({ name: "Fractions" });
    const stranger = boardsAs(otherTutor);
    const notFound = { data: { code: BoardErrorCode.NotFound } };

    expect(await listNames(BoardKind.Board, stranger)).toEqual([]);
    await expect(stranger.rename({ id, name: "Mine" })).rejects.toMatchObject(notFound);
    await expect(stranger.copy({ id, name: "Mine", kind: BoardKind.Board })).rejects.toMatchObject(notFound);
    await expect(stranger.delete({ id })).rejects.toMatchObject(notFound);

    const student = boardsAs(mia);
    const forbidden = { code: "FORBIDDEN" };
    await expect(student.list({ kind: BoardKind.Board })).rejects.toMatchObject(forbidden);
    await expect(student.rename({ id, name: "Mine" })).rejects.toMatchObject(forbidden);
    await expect(student.copy({ id, name: "Mine", kind: BoardKind.Board })).rejects.toMatchObject(forbidden);
    await expect(student.delete({ id })).rejects.toMatchObject(forbidden);

    await boardsAs(admin, tutor).copy({ id, name: "By admin", kind: BoardKind.Board });
    expect((await listNames(BoardKind.Board)).sort()).toEqual(["By admin", "Fractions"]);
  });

  it("leaves the board of a student's homework out of the library", async () => {
    const [studentId, homeworkId, workId, id] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    const { db } = database;
    await db
      .insert(studentTable)
      .values({ id: studentId, tutorId: tutor.userId, userId: mia.userId, name: "Mia", currency: "EUR" });
    await db.insert(homeworkTable).values({ id: homeworkId, tutorId: tutor.userId, title: "Fractions" });
    await db.insert(homeworkWorkTable).values({ id: workId, homeworkId, studentId });
    await db.insert(boardTable).values({ id, tutorId: tutor.userId, workId, name: "Mia's solution" });

    expect(await listNames(BoardKind.Board)).toEqual([]);
    await expect(boards.delete({ id })).rejects.toMatchObject({ data: { code: BoardErrorCode.NotFound } });
  });
});
