import {
  applyUpdate,
  ContentAny,
  ContentBinary,
  ContentDeleted,
  ContentString,
  ContentType,
  decodeStateVector,
  decodeUpdate,
  Doc,
  encodeStateAsUpdate,
  encodeStateVector,
  Item,
} from "yjs";
import { BoardErrors } from "#src/module/board/domain/board.error";

const MAX_NESTING = 32;
const PLAIN_CONTENTS = [ContentBinary, ContentDeleted, ContentString, ContentType];
const EMPTY_STATE_VECTOR = Uint8Array.of(0);

export type BoardSyncType = { change: Uint8Array; stateVector: Uint8Array };

export function requireValidChange(change: Uint8Array): void {
  if (!isValidChange(change)) {
    throw BoardErrors.changeInvalid();
  }
}

function isValidChange(change: Uint8Array): boolean {
  try {
    return decodeUpdate(change).structs.every((struct) => !(struct instanceof Item) || isStorable(struct.content));
  } catch {
    return false;
  }
}

// Yjs reads deeply nested values but overflows the stack when it writes them, so one would close the board for good.
function isStorable(content: Item["content"]): boolean {
  if (content instanceof ContentAny) {
    return content.arr.every((value) => isShallow(value, MAX_NESTING));
  }
  return PLAIN_CONTENTS.some((Content) => content instanceof Content);
}

function isShallow(value: unknown, levels: number): boolean {
  if (typeof value !== "object" || value === null || value instanceof Uint8Array) {
    return true;
  }
  return levels > 0 && Object.values(value).every((child) => isShallow(child, levels - 1));
}

export function mergeChanges(changes: Uint8Array[]): Uint8Array {
  return withDocument(changes, (document) => encodeStateAsUpdate(document));
}

export function getMissingChange(
  changes: Uint8Array[],
  knownStateVector: Uint8Array = EMPTY_STATE_VECTOR,
): BoardSyncType {
  try {
    decodeStateVector(knownStateVector);
  } catch {
    throw BoardErrors.changeInvalid();
  }
  return withDocument(changes, (document) => ({
    change: encodeStateAsUpdate(document, knownStateVector),
    stateVector: encodeStateVector(document),
  }));
}

function withDocument<T>(changes: Uint8Array[], read: (document: Doc) => T): T {
  const document = new Doc();
  try {
    document.transact(() => {
      for (const change of changes) {
        applyUpdate(document, change);
      }
    });
    return read(document);
  } finally {
    document.destroy();
  }
}
