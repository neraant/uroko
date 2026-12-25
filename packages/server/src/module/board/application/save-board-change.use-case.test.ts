import { randomBytes, randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { boardTable } from "@workspace/database/schema/board.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { applyUpdate, Doc, encodeStateAsUpdate, encodeStateVector } from "yjs";
import { BoardCompactor } from "#src/module/board/application/board.compactor";
import { ReadBoardUseCase } from "#src/module/board/application/read-board.use-case";
import { SaveBoardChangeUseCase } from "#src/module/board/application/save-board-change.use-case";
import {
  BoardDrizzleRepository,
  createBoardTransaction,
} from "#src/module/board/infrastructure/board.drizzle.repository";
import { NotFoundError } from "#src/shared/error/app.error";
import { createLogger } from "#src/shared/log/app.logger";

const MEBIBYTE = 1024 * 1024;
const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const otherTutor: ActorType = { userId: "tutor-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const admin: ActorType = { userId: "admin-1", email: "admin@example.com", name: "Admin", role: UserRole.Admin };
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });
const scope = toScope(tutor);

const createPicture = (size: number) => new Uint8Array(randomBytes(size));

function draw(key: string, value: string | Uint8Array): Uint8Array {
  const document = new Doc();
  document.getMap("elements").set(key, value);
  return encodeStateAsUpdate(document);
}

function readKeys(changes: Uint8Array[]): string[] {
  const document = new Doc();
  changes.forEach((change) => {
    applyUpdate(document, change);
  });
  return [...document.getMap("elements").keys()].sort();
}

describe("SaveBoardChangeUseCase", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let boards: BoardDrizzleRepository;
  let readBoard: ReadBoardUseCase;
  let useCase: SaveBoardChangeUseCase;
  let id: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db
      .insert(userTable)
      .values([tutor, otherTutor, admin].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    boards = new BoardDrizzleRepository(db);
    readBoard = new ReadBoardUseCase(boards);
    useCase = new SaveBoardChangeUseCase(
      boards,
      new BoardCompactor(createBoardTransaction(db)),
      createLogger("silent"),
    );
  });

  beforeEach(async () => {
    id = randomUUID();
    await database.db.insert(boardTable).values({ id, tutorId: tutor.userId, name: "Board" });
  });

  afterAll(async () => {
    await database.drop();
  });

  it("keeps every change when many people draw while the log is compacted", async () => {
    const participants = Array.from({ length: 10 }, (_, person) =>
      Array.from({ length: 45 }, (_line, index) => `line-${person}-${index}`),
    );
    const saved: string[] = [];
    const lostWhileReading: string[] = [];
    let isDrawing = true;

    async function readRepeatedly(): Promise<void> {
      while (isDrawing) {
        const expected = [...saved];
        const { change } = await readBoard.execute(scope, { id });
        const found = new Set(readKeys([change]));
        lostWhileReading.push(...expected.filter((key) => !found.has(key)));
      }
    }

    const reading = readRepeatedly();
    await Promise.all(
      participants.map(async (keys) => {
        for (const key of keys) {
          await useCase.execute(scope, { id, change: draw(key, "line") });
          saved.push(key);
        }
      }),
    ).finally(() => {
      isDrawing = false;
    });
    await reading;

    expect(lostWhileReading).toEqual([]);
    expect(readKeys([(await readBoard.execute(scope, { id })).change])).toEqual(participants.flat().sort());
    expect((await boards.measure(id)).logRows).toBeLessThanOrEqual(200);
  });

  it("returns only what a reconnected participant has missed", async () => {
    const participant = new Doc();
    participant.getMap("elements").set("before", "line");
    await useCase.execute(scope, { id, change: encodeStateAsUpdate(participant) });
    await useCase.execute(scope, { id, change: draw("missed", "line") });

    const { change, stateVector } = await readBoard.execute(scope, {
      id,
      stateVector: encodeStateVector(participant),
    });

    expect(readKeys([change])).toEqual(["missed"]);
    applyUpdate(participant, change);
    expect(encodeStateVector(participant)).toEqual(stateVector);
  });

  it("accepts a change of up to 1 MiB and stores nothing from a larger or broken one", async () => {
    await useCase.execute(scope, { id, change: draw("allowed", createPicture(MEBIBYTE - 100)) });

    const tooLarge = useCase.execute(scope, { id, change: draw("large", createPicture(MEBIBYTE)) });
    const broken = useCase.execute(scope, { id, change: draw("broken", "line").slice(0, -3) });

    await expect(tooLarge).rejects.toMatchObject({ code: "BOARD_CHANGE_TOO_LARGE" });
    await expect(broken).rejects.toMatchObject({ code: "BOARD_CHANGE_INVALID" });
    expect(readKeys([(await readBoard.execute(scope, { id })).change])).toEqual(["allowed"]);
  });

  it("stops at 10 MiB of content, not of history", async () => {
    const document = new Doc();
    const redraw = (key: string) => {
      const known = encodeStateVector(document);
      document.getMap("elements").set(key, createPicture(MEBIBYTE - 1000));
      return useCase.execute(scope, { id, change: encodeStateAsUpdate(document, known) });
    };

    for (let version = 0; version < 12; version++) {
      await redraw("same");
    }
    for (let index = 0; index < 9; index++) {
      await redraw(`line-${index}`);
    }

    await expect(redraw("extra")).rejects.toMatchObject({ code: "BOARD_FULL" });
    expect(readKeys([(await readBoard.execute(scope, { id })).change])).toHaveLength(10);
  });

  it("opens a board only in the workspace of its tutor", async () => {
    await useCase.execute(toScope(admin, tutor), { id, change: draw("by-admin", "line") });

    for (const outsider of [toScope(otherTutor), toScope(admin), toScope(admin, otherTutor)]) {
      await expect(useCase.execute(outsider, { id, change: draw("foreign", "line") })).rejects.toBeInstanceOf(
        NotFoundError,
      );
      await expect(readBoard.execute(outsider, { id })).rejects.toBeInstanceOf(NotFoundError);
    }
    expect(readKeys([(await readBoard.execute(scope, { id })).change])).toEqual(["by-admin"]);
  });
});
