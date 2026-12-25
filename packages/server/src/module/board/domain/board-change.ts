import {
  ContentAny,
  ContentBinary,
  ContentDeleted,
  ContentType,
  decodeUpdate,
  type ID,
  Item,
  Map as SharedMap,
} from "yjs";

const ROOT_MAP = "elements";
const MAX_NESTING = 32;
const MAX_CONFLICTS = 20;

/**
 * Yjs trusts its input: some changes that it decodes break or freeze every later reading of the document.
 * So a change may hold only what a board consists of: a map of elements, each a map of plain values.
 */
export function isSafeChange(change: Uint8Array): boolean {
  try {
    const { structs, ds } = decodeUpdate(change);
    const items = structs.filter((struct) => struct instanceof Item);
    const deletions = [...ds.clients.values()].flat();
    return (
      deletions.every(({ clock, len }) => len > 0 && Number.isSafeInteger(clock + len)) &&
      items.every((item) => isMapEntry(item) && isAllowedContent(item)) &&
      !hasManyConflicts(items)
    );
  } catch {
    return false;
  }
}

// `origin` is the previous value of the same key. An entry without it names its map and key.
function isMapEntry({ id, origin, rightOrigin, parent, parentSub }: Item): boolean {
  if (rightOrigin !== null) {
    return false;
  }
  if (origin !== null) {
    return isEarlier(origin, id);
  }
  return parentSub !== null && (isRoot(parent) || (isId(parent) && isEarlier(parent, id)));
}

function isAllowedContent({ content, origin, parent }: Item): boolean {
  if (content instanceof ContentType) {
    return content.type instanceof SharedMap && origin === null && isRoot(parent);
  }
  if (content instanceof ContentAny) {
    return content.arr.every((value) => isShallow(value, MAX_NESTING));
  }
  return content instanceof ContentBinary || content instanceof ContentDeleted;
}

// Yjs compares every pair of values written to one key on top of the same previous value.
function hasManyConflicts(items: Item[]): boolean {
  const counts = new Map<string, number>();
  return items.some(({ origin, parent, parentSub }) => {
    const key = JSON.stringify(origin ?? [parent, parentSub]);
    const count = (counts.get(key) ?? 0) + 1;
    counts.set(key, count);
    return count > MAX_CONFLICTS;
  });
}

// A decoded item keeps the name of its root, which the types of Yjs leave out.
const isRoot = (parent: unknown): boolean => parent === ROOT_MAP;

const isId = (parent: Item["parent"]): parent is ID =>
  typeof parent === "object" && parent !== null && "client" in parent && "clock" in parent;

const isEarlier = (reference: ID, id: ID): boolean => reference.client !== id.client || reference.clock < id.clock;

function isShallow(value: unknown, levels: number): boolean {
  if (typeof value !== "object" || value === null || value instanceof Uint8Array) {
    return true;
  }
  return levels > 0 && Object.values(value).every((child) => isShallow(child, levels - 1));
}
