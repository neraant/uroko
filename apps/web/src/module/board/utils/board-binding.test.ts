import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { BoardBinding } from "@/module/board/utils/board-binding";

type ChangeType = Record<string, unknown>;

const ELEMENT = { x: 0, y: 0, width: 10, height: 10, isDeleted: false };

let nonce = 0;

function createParticipant() {
  const doc = new Y.Doc();
  let elements: ExcalidrawElement[] = [];
  const busyIds = new Set<string>();
  const binding = new BoardBinding(doc, {
    getElements: () => elements,
    getBusyIds: () => busyIds,
    restore: (element, current) => ({ ...element, version: (current?.version ?? 0) + 1, versionNonce: ++nonce }),
    show: (next) => {
      elements = next;
    },
  });

  const find = (id: string) => elements.find((element) => element.id === id);

  return {
    doc,
    binding,
    busyIds,
    find,
    ids: () => elements.map(({ id }) => id),
    change(id: string, change: ChangeType) {
      const current = find(id) ?? { ...ELEMENT, id, index: "a1", version: 0 };
      const next = { ...current, ...change, version: current.version + 1, versionNonce: ++nonce } as ExcalidrawElement;
      elements = [...elements.filter((element) => element.id !== id), next];
      binding.schedule();
    },
  };
}

type ParticipantType = ReturnType<typeof createParticipant>;

function exchange(first: ParticipantType, second: ParticipantType): void {
  first.binding.flush();
  second.binding.flush();
  const fromFirst = Y.encodeStateAsUpdate(first.doc, Y.encodeStateVector(second.doc));
  const fromSecond = Y.encodeStateAsUpdate(second.doc, Y.encodeStateVector(first.doc));
  Y.applyUpdate(second.doc, fromFirst);
  Y.applyUpdate(first.doc, fromSecond);
}

describe("BoardBinding", () => {
  let ada: ParticipantType;
  let mia: ParticipantType;

  beforeEach(() => {
    vi.useFakeTimers();
    ada = createParticipant();
    mia = createParticipant();
    ada.change("shape", { type: "rectangle", strokeColor: "black" });
    exchange(ada, mia);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps both changes when two people edit one element apart", () => {
    ada.change("shape", { x: 100 });
    mia.change("shape", { strokeColor: "red" });
    exchange(ada, mia);

    expect(ada.find("shape")).toMatchObject({ x: 100, strokeColor: "red" });
    expect(mia.find("shape")).toMatchObject({ x: 100, strokeColor: "red" });
  });

  it("sends an image only when its file is uploaded, and without what one browser knows about it", () => {
    ada.change("photo", { type: "image", fileId: null, status: "pending" });
    exchange(ada, mia);
    expect(mia.ids()).toEqual(["shape"]);

    const fileId = "5f0c1a52-6f0b-4a35-9d0e-0a1f8f3c2b11";
    ada.change("photo", { fileId, scale: [1, -1], crop: null, status: "error" });
    exchange(ada, mia);
    expect(mia.find("photo")).toMatchObject({ type: "image", fileId, scale: [1, -1], crop: null });
    expect(mia.find("photo")).not.toHaveProperty("status");
  });

  it("does not replace an element during a local gesture and merges after it", () => {
    mia.busyIds.add("shape");
    mia.change("shape", { width: 50 });
    ada.change("shape", { x: 100 });
    exchange(ada, mia);
    expect(mia.find("shape")).toMatchObject({ x: 0, width: 50 });

    mia.busyIds.clear();
    mia.change("shape", { width: 60 });
    exchange(ada, mia);

    expect(ada.find("shape")).toMatchObject({ x: 100, width: 60 });
    expect(mia.find("shape")).toMatchObject({ x: 100, width: 60 });
  });

  it("deletes and brings back an element for everyone", () => {
    ada.change("shape", { isDeleted: true });
    exchange(ada, mia);
    expect(mia.find("shape")).toMatchObject({ isDeleted: true });

    ada.change("shape", { isDeleted: false });
    exchange(ada, mia);
    expect(mia.find("shape")).toMatchObject({ isDeleted: false });
  });

  it("puts elements in the same order for everyone", () => {
    ada.change("b", { type: "ellipse", index: "a2" });
    mia.change("a", { type: "ellipse", index: "a2" });
    exchange(ada, mia);

    expect(ada.ids()).toEqual(["shape", "a", "b"]);
    expect(mia.ids()).toEqual(["shape", "a", "b"]);
  });

  it("sends a burst of changes as one update", () => {
    const onUpdate = vi.fn();
    ada.doc.on("update", onUpdate);
    for (let x = 1; x <= 20; x++) {
      ada.change("shape", { x });
    }
    expect(onUpdate).not.toHaveBeenCalled();

    vi.advanceTimersByTime(250);
    expect(onUpdate).toHaveBeenCalledOnce();
  });

  it("sends the last changes when the board closes", () => {
    ada.change("shape", { x: 100 });
    ada.binding.destroy();
    Y.applyUpdate(mia.doc, Y.encodeStateAsUpdate(ada.doc));

    expect(mia.find("shape")).toMatchObject({ x: 100 });
  });

  it("does not send changes from a viewer", () => {
    mia.binding.isReadOnly = true;
    mia.change("shape", { x: 100 });
    exchange(ada, mia);

    expect(ada.find("shape")).toMatchObject({ x: 0 });
  });

  it.each([
    ["an iframe with its own page", { type: "iframe", customData: { generationData: { status: "done", html: "" } } }],
    ["a line without points", { type: "line" }],
    ["a position that is not a number", { type: "rectangle", x: "left" }],
    ["a size that would block the tab", { type: "rectangle", width: 1e300 }],
  ])("ignores %s from another person", (_, broken) => {
    ada.doc.getMap("elements").set("broken", new Y.Map(Object.entries({ ...ELEMENT, id: "broken", ...broken })));
    ada.doc.getMap("elements").set("not an element", "text");
    exchange(ada, mia);

    expect(mia.ids()).toEqual(["shape"]);
  });

  it.each([
    ["link", 1],
    ["index", "zzz"],
    ["index", "!"],
    ["groupIds", 5],
    ["boundElements", {}],
    ["strokeWidth", 1e-9],
    ["backgroundColor", "url(//example.com)"],
    ["font", 1],
    ["customData", {}],
  ])("shows an element without its wrong or unknown property %s: %j", (property, value) => {
    const element = { ...ELEMENT, id: "odd", type: "rectangle", [property]: value };
    ada.doc.getMap("elements").set("odd", new Y.Map(Object.entries(element)));
    exchange(ada, mia);

    expect(mia.find("odd")).toMatchObject({ width: 10 });
    expect(mia.find("odd")).not.toHaveProperty(property);
  });
});
