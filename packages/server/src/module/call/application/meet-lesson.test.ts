import { CallErrorCode } from "@workspace/contract/call/call.error-code";
import { groupMemberTable } from "@workspace/database/schema/group.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { admin, createCallFixture, mia, otherTutor, stranger, tutor, WAIT } from "#src/app/call.testing";

const HOUR_MS = 3_600_000;
const LINK = "https://meet.google.com/abc-defg-hij";

describe("a lesson in Google Meet", { timeout: 20_000 }, () => {
  const { realtime, as, input, enter, listPresent, readSession, publish, getDb, runJobs } = createCallFixture();
  let events: string[];

  beforeEach(async () => {
    events = [];
    await realtime.subscribe({
      channel: `lesson:${input().id}`,
      onEvent: (_, { type }) => events.push(type),
      onInterrupted: () => {},
    });
  });

  const change = (changes: Partial<typeof lessonTable.$inferInsert>) => getDb().update(lessonTable).set(changes);
  const moveToMeet = () => change({ format: "meet", meetUrl: LINK });
  const announcePlace = async () => {
    await publish({ type: "lesson.placeChanged", actorId: tutor.userId, lessonId: input().id });
    await runJobs();
  };

  it("gives the link to its people long before the start, and to nobody else", async () => {
    await moveToMeet();
    await change({ startsAt: new Date(Date.now() + 5 * HOUR_MS), endsAt: new Date(Date.now() + 6 * HOUR_MS) });

    expect(await as(tutor).get(input())).toMatchObject({ status: "meet", meetUrl: LINK, isTutor: true });
    expect(await as(admin, tutor).get(input())).toMatchObject({ status: "meet", meetUrl: LINK, isTutor: true });
    expect(await as(mia).get(input())).toMatchObject({ status: "meet", meetUrl: LINK, isTutor: false });
    for (const outsider of [otherTutor, stranger]) {
      await expect(as(outsider).get(input())).rejects.toMatchObject({ data: { code: CallErrorCode.NotFound } });
    }

    await getDb().delete(groupMemberTable);
    await expect(as(mia).get(input())).rejects.toMatchObject({ data: { code: CallErrorCode.NotFound } });
  });

  it("has no call in Uroko", async () => {
    await moveToMeet();

    await expect(as(tutor).join(input())).rejects.toMatchObject({ data: { code: CallErrorCode.NotOpen } });
  });

  it.each([
    { state: "cancelled", changes: { status: "cancelled" as const }, status: "cancelled" },
    { state: "completed", changes: { status: "completed" as const }, status: "ended" },
    {
      state: "over",
      changes: { startsAt: new Date(Date.now() - 2 * HOUR_MS), endsAt: new Date(Date.now() - HOUR_MS) },
      status: "ended",
    },
  ])("hides the link when the lesson is $state", async ({ changes, status }) => {
    await moveToMeet();
    await change(changes);

    expect(await as(mia).get(input())).toMatchObject({ status, meetUrl: null });
  });

  it("closes the call in Uroko and tells everyone who is waiting", async () => {
    await enter(tutor);
    await enter(mia);

    await moveToMeet();
    await announcePlace();

    await vi.waitFor(async () => expect(await listPresent()).toEqual([]), WAIT);
    expect((await readSession()).endedAt).not.toBeNull();
    expect(events.slice(-2)).toEqual(["call.ended", "call.placeChanged"]);
  });

  it("does not close the call when the lesson is held in Uroko again", async () => {
    await enter(tutor);

    await announcePlace();

    expect((await readSession()).endedAt).toBeNull();
    expect(events).toContain("call.placeChanged");
  });
});
