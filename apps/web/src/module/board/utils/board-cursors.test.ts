import type { BoardCursorType, NamedBoardCursorType } from "@workspace/contract/board/board.schema";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BoardCursors } from "@/module/board/utils/board-cursors";

const pointAt = (x: number) => ({ x, y: 0, tool: "pointer" as const, isPressed: false });

function createBoard() {
  const participants = new Map<string, BoardCursors>();

  return {
    open(name: string) {
      const cursors = new BoardCursors();
      const sent: BoardCursorType[] = [];
      let shown: NamedBoardCursorType[] = [];
      cursors.connect((cursor) => {
        sent.push(cursor);
        participants.forEach((participant) => participant.receive({ ...cursor, name }));
      });
      cursors.watch((next) => {
        shown = next;
      });
      participants.set(name, cursors);
      cursors.announce();
      return {
        cursors,
        sent,
        vanish: () => participants.delete(name),
        seen: () => Object.fromEntries(shown.map((cursor) => [cursor.name, cursor.pointer?.x])),
      };
    },
  };
}

describe("BoardCursors", () => {
  let board: ReturnType<typeof createBoard>;

  beforeEach(() => {
    vi.useFakeTimers();
    board = createBoard();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sends nothing while a person is alone on the board", () => {
    const ada = board.open("Ada");
    ada.sent.length = 0;

    ada.cursors.move(pointAt(1));

    expect(ada.sent).toEqual([]);
    expect(ada.seen()).toEqual({});
  });

  it("shows everyone's cursor with the name, also to the one who came later", () => {
    const ada = board.open("Ada");
    ada.cursors.move(pointAt(1));
    const mia = board.open("Mia");
    expect(mia.seen()).toEqual({ Ada: 1 });

    mia.cursors.move(pointAt(2));
    ada.cursors.move(pointAt(3));

    expect(ada.seen()).toEqual({ Mia: 2 });
    expect(mia.seen()).toEqual({ Ada: 3 });
  });

  it("sends a pointer that moved before the others answered", () => {
    const ada = new BoardCursors();
    const sent: BoardCursorType[] = [];
    ada.connect((cursor) => sent.push(cursor));
    ada.announce();
    ada.move(pointAt(1));

    ada.receive({ tabId: crypto.randomUUID(), pointer: null, requestsCursors: false, name: "Mia" });

    expect(sent.at(-1)?.pointer).toEqual(pointAt(1));
  });

  it("hides the cursor of a person who left or has not moved for 30 seconds", () => {
    const ada = board.open("Ada");
    const mia = board.open("Mia");
    const leo = board.open("Leo");
    mia.cursors.move(pointAt(2));
    leo.cursors.move(pointAt(3));

    leo.cursors.leave();
    expect(ada.seen()).toEqual({ Mia: 2, Leo: undefined });

    vi.advanceTimersByTime(30_000);
    expect(ada.seen()).toEqual({ Mia: undefined, Leo: undefined });
  });

  it("keeps sending to a person who only watches, and stops when nobody answers", () => {
    const ada = board.open("Ada");
    const mia = board.open("Mia");

    vi.advanceTimersByTime(60_000);
    ada.cursors.move(pointAt(1));
    vi.advanceTimersByTime(6_000);
    ada.cursors.move(pointAt(2));
    expect(mia.seen()).toEqual({ Ada: 2 });

    mia.vanish();
    vi.advanceTimersByTime(60_000);
    ada.cursors.move(pointAt(3));
    vi.advanceTimersByTime(6_000);
    ada.sent.length = 0;
    ada.cursors.move(pointAt(4));
    expect(ada.sent).toEqual([]);
  });
});
