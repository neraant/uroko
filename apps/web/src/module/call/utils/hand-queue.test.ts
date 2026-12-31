import { expect, it } from "vitest";
import { getHandQueue } from "@/module/call/utils/hand-queue";

it("puts raised hands in the order of raising and leaves out the others", () => {
  const participants = [
    { id: "late", handRaisedAt: "2026-12-30T10:00:05.000Z" },
    { id: "lowered", handRaisedAt: null },
    { id: "b-same-time", handRaisedAt: "2026-12-30T10:00:01.000Z" },
    { id: "a-same-time", handRaisedAt: "2026-12-30T10:00:01.000Z" },
  ];

  expect(getHandQueue(participants).map(({ id }) => id)).toEqual(["a-same-time", "b-same-time", "late"]);
  expect(getHandQueue([])).toEqual([]);
});
