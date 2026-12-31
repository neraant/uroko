import type { BoardCursorType, BoardPointerType, NamedBoardCursorType } from "@workspace/contract/board/board.schema";

type OtherParticipantType = {
  cursor: NamedBoardCursorType;
  heardAt: number;
  askedAt: number | undefined;
  hideTimer: ReturnType<typeof setTimeout>;
};

type SendType = (cursor: BoardCursorType) => void;
type ListenerType = (cursors: NamedBoardCursorType[]) => void;

const SILENCE_MS = 30_000;
const ANSWER_MS = 5_000;

export class BoardCursors {
  private readonly tabId = crypto.randomUUID();
  private readonly others = new Map<string, OtherParticipantType>();
  private pointer: BoardPointerType | null = null;
  private listener: ListenerType | undefined;
  private send: SendType = () => undefined;

  connect(send: SendType): void {
    this.send = send;
  }

  watch(listener: ListenerType): VoidFunction {
    this.listener = listener;
    this.show();
    return () => {
      this.listener = undefined;
    };
  }

  announce(): void {
    this.sendOwn({ requestsCursors: true });
  }

  move(pointer: BoardPointerType): void {
    this.pointer = pointer;
    this.forgetGone();
    if (this.others.size > 0) {
      this.sendOwn({ requestsCursors: this.askSilent() });
    }
  }

  receive(cursor: NamedBoardCursorType): void {
    const { tabId, requestsCursors } = cursor;
    if (tabId === this.tabId) {
      return;
    }
    const hasUnseenPointer = !this.others.has(tabId) && this.pointer !== null;
    clearTimeout(this.others.get(tabId)?.hideTimer);
    this.others.set(tabId, {
      cursor,
      heardAt: Date.now(),
      askedAt: undefined,
      hideTimer: setTimeout(() => this.hide(tabId), SILENCE_MS),
    });
    this.show();
    if (requestsCursors || hasUnseenPointer) {
      this.sendOwn({ requestsCursors: false });
    }
  }

  leave(send = this.send): void {
    this.pointer = null;
    if (this.others.size > 0) {
      send(this.getOwn({ requestsCursors: false }));
    }
    this.others.forEach(({ hideTimer }) => clearTimeout(hideTimer));
    this.others.clear();
    this.show();
  }

  private sendOwn({ requestsCursors }: { requestsCursors: boolean }): void {
    this.send(this.getOwn({ requestsCursors }));
  }

  private getOwn({ requestsCursors }: { requestsCursors: boolean }): BoardCursorType {
    return { tabId: this.tabId, pointer: this.pointer, requestsCursors };
  }

  private forgetGone(): void {
    const answersUntil = Date.now() - ANSWER_MS;
    for (const [id, { askedAt }] of this.others) {
      if (askedAt !== undefined && askedAt < answersUntil) {
        this.others.delete(id);
      }
    }
  }

  private askSilent(): boolean {
    const now = Date.now();
    const silent = [...this.others.values()].filter(
      ({ heardAt, askedAt }) => askedAt === undefined && heardAt <= now - SILENCE_MS,
    );
    for (const other of silent) {
      other.askedAt = now;
    }
    return silent.length > 0;
  }

  private hide(tabId: string): void {
    const other = this.others.get(tabId);
    if (other) {
      other.cursor = { ...other.cursor, pointer: null };
      this.show();
    }
  }

  private show(): void {
    this.listener?.([...this.others.values()].map(({ cursor }) => cursor));
  }
}
