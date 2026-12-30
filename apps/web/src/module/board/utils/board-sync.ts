import type { BoardCursorType } from "@workspace/contract/board/board.schema";
import * as Y from "yjs";

export type BoardSyncStateType = { status: "saved" | "saving" | "offline" } | { status: "rejected"; error: unknown };

export type BoardTransportType = {
  /** Returns everything the document with this state vector does not have. */
  load: (stateVector: Uint8Array) => Promise<Uint8Array>;
  save: (sent: { change?: Uint8Array; cursor?: BoardCursorType }) => Promise<void>;
  /** The server refused the change, so sending it again cannot help. */
  isRejection: (error: unknown) => boolean;
  maxChangeBytes: number;
};

const FIRST_RETRY_MS = 1_000;
const MAX_RETRY_MS = 10_000;
const REFRESH_RETRY_MS = 3_000;
const REQUEST_INTERVAL_MS = 250;

/**
 * Sends local changes of a document one request at a time and applies other people's changes. Unsent changes wait for
 * the connection, also after `close`.
 */
export class BoardSync {
  private readonly unsent: Uint8Array[] = [];
  private cursor: BoardCursorType | undefined;
  private nextRequestAt = 0;
  private status: BoardSyncStateType["status"] = "saved";
  private isClosed = false;
  private isSending = false;
  private retryDelay = FIRST_RETRY_MS;
  private wakeUp: VoidFunction | undefined;

  constructor(
    private readonly doc: Y.Doc,
    private readonly transport: BoardTransportType,
    private readonly onState: (state: BoardSyncStateType) => void,
  ) {
    doc.on("update", this.onUpdate);
  }

  get hasUnsent(): boolean {
    return this.unsent.length > 0;
  }

  receive(change: Uint8Array): void {
    Y.applyUpdate(this.doc, change, this);
  }

  sendCursor(cursor: BoardCursorType): void {
    this.cursor = { ...cursor, requestsCursors: cursor.requestsCursors || this.cursor?.requestsCursors === true };
    void this.send();
  }

  /** Call when the connection is back: missed changes arrive and waiting ones leave at once. */
  async refresh(): Promise<void> {
    this.wakeUp?.();
    while (!this.isClosed) {
      try {
        const missed = await this.transport.load(Y.encodeStateVector(this.doc));
        if (missed.byteLength > 0) {
          this.receive(missed);
        }
        return;
      } catch (error) {
        if (this.transport.isRejection(error)) {
          this.setState({ status: "rejected", error });
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, REFRESH_RETRY_MS));
      }
    }
  }

  close(): void {
    this.isClosed = true;
    this.doc.off("update", this.onUpdate);
  }

  private readonly onUpdate = (change: Uint8Array, origin: unknown): void => {
    if (origin === this) {
      return;
    }
    this.unsent.push(change);
    void this.send();
  };

  private async send(): Promise<void> {
    if (this.isSending || this.status === "rejected") {
      return;
    }
    this.isSending = true;

    while (this.hasUnsent || this.cursor) {
      const delay = this.nextRequestAt - Date.now();
      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      this.nextRequestAt = Date.now() + REQUEST_INTERVAL_MS;
      const cursor = this.cursor;
      this.cursor = undefined;
      if (!this.hasUnsent) {
        await this.transport.save({ cursor }).catch(() => undefined);
        continue;
      }

      this.setState({ status: this.status === "offline" ? "offline" : "saving" });
      const batch = this.takeBatch();
      try {
        await this.transport.save({ change: batch.change, cursor });
        this.unsent.splice(0, batch.count);
        this.retryDelay = FIRST_RETRY_MS;
        this.setState({ status: this.hasUnsent ? "saving" : "saved" });
      } catch (error) {
        if (this.transport.isRejection(error)) {
          this.setState({ status: "rejected", error });
          break;
        }
        this.setState({ status: "offline" });
        await this.waitForRetry();
      }
    }

    this.isSending = false;
  }

  private takeBatch(): { change: Uint8Array; count: number } {
    let bytes = 0;
    const tooLongAt = this.unsent.findIndex((change) => (bytes += change.byteLength) > this.transport.maxChangeBytes);
    const count = tooLongAt === -1 ? this.unsent.length : Math.max(tooLongAt, 1);
    return { change: Y.mergeUpdates(this.unsent.slice(0, count)), count };
  }

  private async waitForRetry(): Promise<void> {
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, this.retryDelay);
      this.wakeUp = () => {
        clearTimeout(timer);
        resolve();
      };
    });
    this.wakeUp = undefined;
    this.retryDelay = Math.min(this.retryDelay * 2, MAX_RETRY_MS);
  }

  private setState(state: BoardSyncStateType): void {
    if (state.status !== this.status) {
      this.status = state.status;
      this.onState(state);
    }
  }
}
