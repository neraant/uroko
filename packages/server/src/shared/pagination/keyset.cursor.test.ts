import { expect, it } from "vitest";
import { ValidationError } from "#src/shared/error/app.error";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

const ID = "8f14e45f-ceea-467f-9b5a-1f0e6f1d2c3b";
const row = { id: ID, createdAt: new Date("2026-01-02T03:04:05.678Z") };

it("continues after the last row of a page", () => {
  const { items, nextCursor } = toPage([row, { ...row, id: "ignored" }], 1);

  expect(items).toEqual([row]);
  expect(decodeCursor(nextCursor ?? "")).toEqual(row);
});

it("has no next page when the rows fit the limit exactly", () => {
  expect(toPage([row], 1)).toEqual({ items: [row], nextCursor: null });
});

it.each([
  ["not encoded", "not-a-cursor"],
  ["with an id that is not a uuid", encode("2026-01-02T03:04:05.678Z_1")],
  ["with a year that Postgres does not know", encode(`0000-01-01T00:00:00.000Z_${ID}`)],
])("rejects a cursor that is %s", (_name, cursor) => {
  expect(() => decodeCursor(cursor)).toThrow(ValidationError);
});

function encode(value: string): string {
  return Buffer.from(value).toString("base64url");
}
