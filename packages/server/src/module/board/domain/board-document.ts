import { applyUpdate, decodeStateVector, Doc, encodeStateAsUpdate, encodeStateVector } from "yjs";
import { isSafeChange } from "#src/module/board/domain/board-change";
import { BoardErrors } from "#src/module/board/domain/board.error";

const EMPTY_STATE_VECTOR = Uint8Array.of(0);

export type BoardSyncType = { change: Uint8Array; stateVector: Uint8Array };

export function requireValidChange(change: Uint8Array): void {
  if (!isSafeChange(change)) {
    throw BoardErrors.changeInvalid();
  }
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
