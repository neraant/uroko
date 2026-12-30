import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { BoardErrorCode } from "@workspace/contract/board/board.error-code";
import { MAX_BOARD_IMAGES } from "@workspace/contract/board/board.schema";
import { FileErrorCode } from "@workspace/contract/file/file.error-code";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { TransactionType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { boardTable, lessonBoardTable } from "@workspace/database/schema/board.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { AddBoardImageUseCase } from "#src/module/board/application/add-board-image.use-case";
import { BoardAccess } from "#src/module/board/application/board.access";
import {
  BoardDrizzleRepository,
  createBoardImageTransaction,
} from "#src/module/board/infrastructure/board.drizzle.repository";
import { FileTarget } from "#src/shared/file/file.port";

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
const asSelf = (actor: ActorType): ScopeType => ({ actor, workspace: actor });

describe("AddBoardImageUseCase", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let modules: ReturnType<typeof createTestApp>["modules"];
  let useCase: AddBoardImageUseCase;
  let id: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    await database.db
      .insert(userTable)
      .values([tutor, otherTutor, mia, leo].map(({ userId, ...user }) => ({ id: userId, ...user })));
  });

  beforeEach(async () => {
    const { db } = database;
    ({ modules } = createTestApp(db));
    const access = new BoardAccess(new BoardDrizzleRepository(db), () => modules.lesson.api);
    useCase = new AddBoardImageUseCase(
      access,
      createBoardImageTransaction(db, (tx) => modules.file.api.bindTo(tx)),
    );

    await db.delete(lessonTable);
    await db.delete(studentTable);
    await db.delete(fileTable);
    id = randomUUID();
    await db.insert(boardTable).values({ id, tutorId: tutor.userId, name: "Board" });
  });

  afterAll(async () => {
    await database.drop();
  });

  async function openToMia(status: "scheduled" | "completed"): Promise<void> {
    const [studentId, lessonId] = [randomUUID(), randomUUID()];
    const { db } = database;
    const startsAt = new Date();
    await db
      .insert(studentTable)
      .values({ id: studentId, tutorId: tutor.userId, userId: mia.userId, name: "Mia", currency: "EUR" });
    await db.insert(lessonTable).values({
      id: lessonId,
      tutorId: tutor.userId,
      studentId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + HOUR_MS),
      format: "uroko",
      status,
    });
    await db.insert(lessonParticipantTable).values({ lessonId, studentId, price: 15_00, currency: "EUR" });
    await db.insert(lessonBoardTable).values({ lessonId, boardId: id, isOpenToStudents: true });
  }

  async function upload(owner: ActorType, name = "photo.png"): Promise<string> {
    const fileId = randomUUID();
    await database.db.insert(fileTable).values({
      id: fileId,
      ownerId: owner.userId,
      uploadedBy: owner.userId,
      storageKey: `file/${fileId}`,
      name,
      contentType: "image/png",
      size: 5,
      status: "ready",
    });
    return fileId;
  }

  const readImages = (boardId = id) =>
    database.db.transaction(async (tx) => {
      const files = await modules.file.api.bindTo(tx).listFiles(FileTarget.Board, [boardId]);
      return files.get(boardId)?.map((file) => file.id);
    });

  const canOpen = (actor: ActorType) =>
    database.db.transaction((tx: TransactionType) => modules.board.fileAccess.board(asSelf(actor), id, tx));

  it("opens an image of a student to everyone on the board and to nobody else", async () => {
    await openToMia("scheduled");
    const fileId = await upload(mia);

    await useCase.execute(asSelf(mia), { id, fileId });

    expect(await readImages()).toEqual([fileId]);
    expect(await canOpen(tutor)).toBe(true);
    expect(await canOpen(mia)).toBe(true);
    expect(await canOpen(leo)).toBe(false);
    expect(await canOpen(otherTutor)).toBe(false);
    const [file] = await database.db.select().from(fileTable).where(eq(fileTable.id, fileId));
    expect(file?.ownerId).toBe(tutor.userId);
  });

  it("keeps every image when several are added at once, and a repeated request changes nothing", async () => {
    const fileIds = await Promise.all(Array.from({ length: 5 }, () => upload(tutor)));

    await Promise.all([...fileIds, ...fileIds].map((fileId) => useCase.execute(asSelf(tutor), { id, fileId })));

    expect((await readImages())?.sort()).toEqual([...fileIds].sort());
  });

  it("refuses those who cannot draw, another person's file and a file that is not an image", async () => {
    await openToMia("completed");
    const refuse = async (actor: ActorType, fileId: string, code: string) =>
      expect(useCase.execute(asSelf(actor), { id, fileId })).rejects.toMatchObject({ code });

    await refuse(mia, await upload(mia), BoardErrorCode.DrawingForbidden);
    await refuse(otherTutor, await upload(otherTutor), BoardErrorCode.NotFound);
    await refuse(tutor, await upload(otherTutor), FileErrorCode.NotFound);
    await refuse(tutor, await upload(tutor, "notes.pdf"), BoardErrorCode.ImageNotSupported);
    expect(await readImages()).toEqual([]);
  });

  it("limits the number of images on a board", async () => {
    const fileIds = await Promise.all(Array.from({ length: MAX_BOARD_IMAGES }, () => upload(tutor)));
    await database.db.transaction((tx) =>
      modules.file.api
        .bindTo(tx)
        .replaceFiles(asSelf(tutor), { target: { type: FileTarget.Board, id }, spaceOwnerId: tutor.userId, fileIds }),
    );

    const extra = useCase.execute(asSelf(tutor), { id, fileId: await upload(tutor) });

    await expect(extra).rejects.toMatchObject({ code: BoardErrorCode.TooManyImages });
    expect(await readImages()).toHaveLength(MAX_BOARD_IMAGES);
  });
});
