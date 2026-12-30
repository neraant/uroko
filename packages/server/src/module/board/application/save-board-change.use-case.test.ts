import { randomBytes, randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { BoardErrorCode } from "@workspace/contract/board/board.error-code";
import { BOARD_CHANGED_EVENT, getBoardChannel } from "@workspace/contract/board/board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { boardTable } from "@workspace/database/schema/board.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { applyUpdate, Doc, encodeStateAsUpdate, encodeStateVector, Map as SharedMap, mergeUpdates } from "yjs";
import { createTestApp } from "#src/app/app.testing";
import { BoardAccess } from "#src/module/board/application/board.access";
import { BoardCompactor } from "#src/module/board/application/board.compactor";
import { ReadBoardUseCase } from "#src/module/board/application/read-board.use-case";
import { SaveBoardChangeUseCase } from "#src/module/board/application/save-board-change.use-case";
import {
  BoardDrizzleRepository,
  createBoardTransaction,
} from "#src/module/board/infrastructure/board.drizzle.repository";
import { NotFoundError } from "#src/shared/error/app.error";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevRealtime } from "#src/shared/service/realtime/realtime.dev.adapter";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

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

function encodeChange(edit: (elements: SharedMap<unknown>, document: Doc) => void): Uint8Array {
  const document = new Doc();
  edit(document.getMap("elements"), document);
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
  let realtime: RealtimePortType;
  let id: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db
      .insert(userTable)
      .values([tutor, otherTutor, admin].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    boards = new BoardDrizzleRepository(db);
    const logger = createLogger("silent");
    realtime = createDevRealtime(logger);
    const { modules } = createTestApp(db);
    const access = new BoardAccess(boards, () => modules.lesson.api);
    const compactor = new BoardCompactor(createBoardTransaction(db));
    readBoard = new ReadBoardUseCase(boards, access);
    useCase = new SaveBoardChangeUseCase(boards, access, compactor, realtime, logger);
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

  it("sends a saved change to the channel of the board, and only a signal when it is large", async () => {
    const events: unknown[] = [];
    const { unsubscribe } = await realtime.subscribe({
      channel: getBoardChannel(id),
      onEvent: (_channel, event) => void events.push(event),
      onInterrupted: () => undefined,
    });
    const change = draw("line", "line");

    await useCase.execute(scope, { id, change });
    await useCase.execute(scope, { id, change: draw("picture", createPicture(MEBIBYTE / 2)) });
    await useCase.execute(scope, { id, change: Uint8Array.of(9) }).catch(() => undefined);
    await unsubscribe();

    expect(events).toEqual([
      { type: BOARD_CHANGED_EVENT, data: { change: Buffer.from(change).toString("base64") } },
      { type: BOARD_CHANGED_EVENT, data: { change: null } },
    ]);
  });

  it("shows a cursor with the name of the person, together with a change or alone, and saves nothing", async () => {
    const events: unknown[] = [];
    const { unsubscribe } = await realtime.subscribe({
      channel: getBoardChannel(id),
      onEvent: (_channel, event) => void events.push(event),
      onInterrupted: () => undefined,
    });
    const cursor = {
      tabId: randomUUID(),
      pointer: { x: 10, y: -20, tool: "pointer" as const, isPressed: false },
      requestsCursors: true,
    };
    const change = draw("line", "line");

    await useCase.execute(scope, { id, cursor });
    expect(await boards.listChanges(id)).toEqual([]);
    await useCase.execute(scope, { id, change, cursor });
    await expect(useCase.execute(toScope(otherTutor), { id, cursor })).rejects.toBeInstanceOf(NotFoundError);
    await unsubscribe();

    const shown = { ...cursor, name: "Tutor" };
    expect(events).toEqual([
      { type: BOARD_CHANGED_EVENT, data: { cursor: shown } },
      { type: BOARD_CHANGED_EVENT, data: { change: Buffer.from(change).toString("base64"), cursor: shown } },
    ]);
  });

  it("accepts a change of up to 1 MiB and stores nothing from a larger or broken one", async () => {
    await useCase.execute(scope, { id, change: draw("allowed", createPicture(MEBIBYTE - 100)) });

    const tooLarge = useCase.execute(scope, { id, change: draw("large", createPicture(MEBIBYTE)) });
    const broken = useCase.execute(scope, { id, change: draw("broken", "line").slice(0, -3) });

    await expect(tooLarge).rejects.toMatchObject({ code: BoardErrorCode.ChangeTooLarge });
    await expect(broken).rejects.toMatchObject({ code: BoardErrorCode.ChangeInvalid });
    expect(readKeys([(await readBoard.execute(scope, { id })).change])).toEqual(["allowed"]);
  });

  it.each([
    [
      "a value nested too deeply",
      () => encodeChange((elements) => elements.set("a", JSON.parse("[".repeat(100) + "]".repeat(100)) as unknown)),
    ],
    [
      "a map inside an element",
      () => encodeChange((elements) => elements.set("a", new SharedMap([["b", new SharedMap()]]))),
    ],
    ["a list", () => encodeChange((_, document) => document.getArray("list").push([1]))],
    ["another root", () => encodeChange((_, document) => document.getMap("other").set("a", 1))],
    ["a value that follows a later one of its own author", () => Uint8Array.of(1, 1, 5, 0, 0x88, 5, 7, 1, 125, 1, 0)],
    [
      "many values fighting for one key",
      () => mergeUpdates(Array.from({ length: 21 }, () => encodeChange((elements) => elements.set("a", 1)))),
    ],
  ])("refuses a crafted change: %s", async (_name, craft) => {
    const saving = useCase.execute(scope, { id, change: craft() });

    await expect(saving).rejects.toMatchObject({ code: BoardErrorCode.ChangeInvalid });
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

    await expect(redraw("extra")).rejects.toMatchObject({ code: BoardErrorCode.Full });
    expect(readKeys([(await readBoard.execute(scope, { id })).change])).toHaveLength(10);

    const eraser = new Doc();
    applyUpdate(eraser, (await readBoard.execute(scope, { id })).change);
    const known = encodeStateVector(eraser);
    eraser.getMap("elements").clear();
    await useCase.execute(scope, { id, change: encodeStateAsUpdate(eraser, known) });
    await useCase.execute(scope, { id, change: draw("again", createPicture(MEBIBYTE - 1000)) });
    expect(readKeys([(await readBoard.execute(scope, { id })).change])).toEqual(["again"]);
  });

  it("answers that the board is gone when it is deleted while someone draws", async () => {
    await useCase.execute(scope, { id, change: draw("before", "line") });
    await database.db.delete(boardTable).where(eq(boardTable.id, id));

    const late = useCase.execute(scope, { id, change: draw("late", "line") });

    await expect(late).rejects.toMatchObject({ code: BoardErrorCode.NotFound });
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
