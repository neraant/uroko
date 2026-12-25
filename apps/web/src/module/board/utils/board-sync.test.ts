import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { BoardSync, type BoardSyncStateType } from "@/module/board/utils/board-sync";

class RejectionError extends Error {}

function createServer() {
  const doc = new Y.Doc();
  return {
    doc,
    failure: undefined as Error | undefined,
    requests: [] as number[],
    connect(maxChangeBytes = 10_000) {
      const local = new Y.Doc();
      const statuses: BoardSyncStateType["status"][] = [];
      const sync = new BoardSync(
        local,
        {
          load: (stateVector) =>
            this.failure ? Promise.reject(this.failure) : Promise.resolve(Y.encodeStateAsUpdate(doc, stateVector)),
          save: (change) => {
            this.requests.push(change.byteLength);
            if (this.failure) {
              return Promise.reject(this.failure);
            }
            Y.applyUpdate(doc, change);
            return Promise.resolve();
          },
          isRejection: (error) => error instanceof RejectionError,
          maxChangeBytes,
        },
        ({ status }) => statuses.push(status),
      );
      return { sync, statuses, map: local.getMap("elements") };
    },
  };
}

describe("BoardSync", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps what was drawn offline and merges it with other people's changes", async () => {
    const server = createServer();
    const { sync, map, statuses } = server.connect();
    server.failure = new Error("no connection");
    map.set("mine", 1);
    map.set("mine too", 2);
    server.doc.getMap("elements").set("theirs", 3);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(statuses).toEqual(["saving", "offline"]);
    expect(sync.hasUnsent).toBe(true);

    server.failure = undefined;
    await sync.refresh();
    await vi.advanceTimersByTimeAsync(0);

    const merged = { mine: 1, "mine too": 2, theirs: 3 };
    expect(map.toJSON()).toEqual(merged);
    expect(server.doc.getMap("elements").toJSON()).toEqual(merged);
    expect(statuses.at(-1)).toBe("saved");
    expect(sync.hasUnsent).toBe(false);
  });

  it("splits a long offline session into requests the server accepts", async () => {
    const server = createServer();
    const { map } = server.connect(1_000);
    server.failure = new Error("no connection");
    for (let index = 0; index < 20; index++) {
      map.set(`element ${index}`, "x".repeat(300));
    }
    await vi.advanceTimersByTimeAsync(0);
    server.requests.length = 0;
    server.failure = undefined;
    await vi.advanceTimersByTimeAsync(20_000);

    expect(server.doc.getMap("elements").size).toBe(20);
    expect(Math.max(...server.requests)).toBeLessThanOrEqual(1_000);
  });

  it("does not repeat a change that the server refused", async () => {
    const server = createServer();
    const { map, statuses } = server.connect();
    server.failure = new RejectionError();
    map.set("mine", 1);
    await vi.advanceTimersByTimeAsync(0);
    map.set("mine", 2);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(server.requests).toHaveLength(1);
    expect(statuses).toEqual(["saving", "rejected"]);
  });

  it("asks for missed changes again when the first try fails", async () => {
    const server = createServer();
    const { sync, map } = server.connect();
    server.doc.getMap("elements").set("theirs", 1);
    server.failure = new Error("no connection");
    void sync.refresh();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(map.toJSON()).toEqual({});

    server.failure = undefined;
    await vi.advanceTimersByTimeAsync(3_000);
    expect(map.toJSON()).toEqual({ theirs: 1 });
  });

  it("sends the rest after the board is closed", async () => {
    const server = createServer();
    const { sync, map } = server.connect();
    server.failure = new Error("no connection");
    map.set("mine", 1);
    sync.close();
    await vi.advanceTimersByTimeAsync(500);
    server.failure = undefined;
    await vi.advanceTimersByTimeAsync(1_000);

    expect(server.doc.getMap("elements").toJSON()).toEqual({ mine: 1 });
  });
});
