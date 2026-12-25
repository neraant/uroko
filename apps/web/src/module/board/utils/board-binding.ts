import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import * as Y from "yjs";
import { parseBoardElement } from "@/module/board/utils/board-element.schema";

export type BoardSceneType = {
  getElements: () => readonly ExcalidrawElement[];
  /** Elements in the middle of a local gesture. Replacing them would break it. */
  getBusyIds: () => ReadonlySet<string>;
  /** Fills in missing properties and gives the element a version above `current`. */
  restore: (element: ExcalidrawElement, current: ExcalidrawElement | undefined) => ExcalidrawElement | undefined;
  /** Shows the elements without adding them to the undo history. */
  show: (elements: ExcalidrawElement[]) => void;
};

type StoredElementType = Y.Map<unknown>;

const FLUSH_INTERVAL_MS = 250;

function getStoredElements(doc: Y.Doc): Y.Map<StoredElementType> {
  return doc.getMap("elements");
}

/**
 * Keeps a scene and a Yjs document equal. Every property of an element is stored separately, so when two people
 * change one element at once, both changes survive. Versions stay local: each scene counts its own.
 */
export class BoardBinding {
  private readonly stored: Y.Map<StoredElementType>;
  private readonly synced = new Map<string, ExcalidrawElement>();
  private readonly incoming = new Set<string>();
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly doc: Y.Doc,
    private readonly scene: BoardSceneType,
    /** A viewer's scene changes too, for example when Excalidraw repairs the order. That is not sent. */
    public isReadOnly = false,
  ) {
    this.stored = getStoredElements(doc);
    this.stored.observeDeep(this.onStoredChange);
    this.stored.forEach((_, id) => this.incoming.add(id));
    this.pull();
  }

  /** Call on every change of the scene. Changes reach the document in batches. */
  schedule(): void {
    this.timer ??= setTimeout(() => this.flush(), FLUSH_INTERVAL_MS);
  }

  flush(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.push();
    this.pull();
  }

  destroy(): void {
    clearTimeout(this.timer);
    this.push();
    this.stored.unobserveDeep(this.onStoredChange);
  }

  private readonly onStoredChange = (events: Y.YEvent<Y.AbstractType<unknown>>[], transaction: Y.Transaction): void => {
    if (transaction.origin === this) {
      return;
    }

    for (const event of events) {
      const ids = event.target === this.stored ? event.changes.keys.keys() : [String(event.path[0])];
      for (const id of ids) {
        this.incoming.add(id);
      }
    }
    this.flush();
  };

  private push(): void {
    const changed = this.scene
      .getElements()
      .filter((element) => element.versionNonce !== this.synced.get(element.id)?.versionNonce);
    if (this.isReadOnly || changed.length === 0) {
      return;
    }

    this.doc.transact(() => {
      for (const element of changed) {
        const sent = parseBoardElement(element);
        if (sent) {
          this.store(sent);
          this.synced.set(element.id, { ...element });
        }
      }
    }, this);
  }

  private store(element: ExcalidrawElement): void {
    const synced = new Map<string, unknown>(Object.entries(this.synced.get(element.id) ?? {}));
    let target = this.stored.get(element.id);
    if (!target) {
      target = new Y.Map();
      this.stored.set(element.id, target);
    }

    for (const [key, value] of Object.entries(element)) {
      if (!isSame(value, synced.get(key))) {
        target.set(key, value);
      }
    }
  }

  private pull(): void {
    const busyIds = this.scene.getBusyIds();
    const readyIds = [...this.incoming].filter((id) => !busyIds.has(id));
    if (readyIds.length === 0) {
      return;
    }

    const elements = new Map(this.scene.getElements().map((element) => [element.id, element]));
    let hasChanges = false;
    for (const id of readyIds) {
      this.incoming.delete(id);
      const element = this.read(id, elements.get(id));
      if (element) {
        elements.set(id, element);
        this.synced.set(id, { ...element });
        hasChanges = true;
      }
    }

    if (hasChanges) {
      this.scene.show([...elements.values()].sort(compareOrder));
    }
  }

  private read(id: string, current: ExcalidrawElement | undefined): ExcalidrawElement | undefined {
    const stored: unknown = this.stored.get(id);
    const element = stored instanceof Y.Map ? parseBoardElement(stored.toJSON()) : undefined;
    if (!element || element.id !== id || (element.isDeleted && !current)) {
      return undefined;
    }

    const restored = this.scene.restore(element, current);
    if (restored || !element.isDeleted || !current) {
      return restored;
    }
    // Excalidraw drops elements without a size, and an emptied text is deleted with no size.
    return this.scene.restore({ ...current, isDeleted: true }, current);
  }
}

function isSame(left: unknown, right: unknown): boolean {
  return Object.is(left, right) || (typeof left === "object" && JSON.stringify(left) === JSON.stringify(right));
}

function compareOrder(left: ExcalidrawElement, right: ExcalidrawElement): number {
  const leftKey = left.index ?? "";
  const rightKey = right.index ?? "";
  if (leftKey === rightKey) {
    return left.id < right.id ? -1 : 1;
  }
  return leftKey < rightKey ? -1 : 1;
}
