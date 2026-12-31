import { randomUUID } from "node:crypto";
import { CallErrorCode } from "@workspace/contract/call/call.error-code";
import { callSessionTable } from "@workspace/database/schema/call.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { admin, createCallFixture, leo, mia, otherTutor, tutor, WAIT } from "#src/app/call.testing";

const MINUTE_MS = 60_000;

describe("ending a call", { timeout: 20_000 }, () => {
  const fixture = createCallFixture();
  const { video, realtime, as, input, connect, enter, drop, listPresent, readSession, passMinutes } = fixture;
  const { runJobs, runSweep, sendVideoEvent, getDb } = fixture;
  let events: string[];

  beforeEach(async () => {
    events = [];
    await realtime.subscribe({
      channel: `lesson:${input().id}`,
      onEvent: (_, { type }) => events.push(type),
      onInterrupted: () => {},
    });
  });

  const readStatus = async (actor: typeof tutor) => (await as(actor).get(input())).status;

  const startLesson = () =>
    getDb()
      .update(lessonTable)
      .set({ startsAt: new Date(Date.now() - 20 * MINUTE_MS) });

  async function report(type: "participantJoined" | "participantLeft", { userId }: typeof tutor): Promise<void> {
    await sendVideoEvent({ type, room: (await readSession()).id, identity: userId });
  }

  async function enterAsSeen(actor: typeof tutor): Promise<void> {
    await enter(actor);
    await report("participantJoined", actor);
  }

  it("ends the call for everyone, and nobody returns with an old token", async () => {
    await enterAsSeen(tutor);
    await enter(mia);
    const { token } = await as(leo).join(input());
    await startLesson();

    await as(tutor).end(input());
    await as(tutor).end(input());
    await runJobs();

    await vi.waitFor(async () => expect(await listPresent()).toEqual([]), WAIT);
    await expect(connect(token)).rejects.toBeDefined();
    expect(await readStatus(mia)).toBe("ended");
    await expect(as(mia).join(input())).rejects.toMatchObject({ data: { code: CallErrorCode.NotOpen } });
    expect(events.filter((type) => type === "call.ended")).toHaveLength(1);
  });

  it("lets the tutor start again until the lesson is over, and the students follow", async () => {
    await enterAsSeen(tutor);
    await as(tutor).end(input());
    expect(await readStatus(mia)).toBe("waiting");
    await startLesson();
    const { id } = await readSession();
    await getDb().update(callSessionTable).set({ endedAt: new Date() });
    expect(await readStatus(mia)).toBe("ended");

    await enter(tutor);

    expect(await readStatus(mia)).toBe("open");
    expect((await readSession()).id).not.toBe(id);
  });

  it("lets only the lesson's tutor and an admin end the call, and only the tutor report leaving", async () => {
    await enterAsSeen(tutor);

    for (const action of ["end", "leave"] as const) {
      await expect(as(mia)[action](input())).rejects.toMatchObject({ data: { code: CallErrorCode.NotModerator } });
      await expect(as(otherTutor)[action](input())).rejects.toMatchObject({ data: { code: CallErrorCode.NotFound } });
    }
    await expect(as(admin, tutor).leave(input())).rejects.toMatchObject({ data: { code: CallErrorCode.NotModerator } });
    expect(await readSession()).toMatchObject({ tutorLeftAt: null, endedAt: null });

    await as(admin, tutor).end(input());
    expect((await readSession()).endedAt).not.toBeNull();
  });

  it.each([
    { source: "the tutor's browser", tell: () => as(tutor).leave(input()) },
    { source: "LiveKit", tell: () => report("participantLeft", tutor) },
    { source: "the sweep, when the event was lost", tell: () => runSweep() },
  ])("closes the call 10 minutes after the tutor left, as told by $source", async ({ tell }) => {
    await enterAsSeen(tutor);
    await enter(mia);
    expect((await as(mia).get(input())).closesWithoutTutorAt).toBeNull();
    await drop(tutor);

    await tell();
    const { tutorLeftAt } = await readSession();
    expect((await as(mia).get(input())).closesWithoutTutorAt).toEqual(
      new Date((tutorLeftAt?.getTime() ?? 0) + 10 * MINUTE_MS),
    );
    expect(events).toContain("call.tutorLeft");

    await passMinutes(9);
    await runJobs();
    expect(await listPresent()).toEqual(["mia"]);

    await passMinutes(1);
    await runJobs();
    await vi.waitFor(async () => expect(await listPresent()).toEqual([]), WAIT);
    expect((await readSession()).endedAt).not.toBeNull();
    expect(events).toContain("call.ended");
  });

  it("keeps the call when the tutor returns, also when LiveKit did not report it", async () => {
    await enterAsSeen(tutor);
    await enter(mia);
    await drop(tutor);
    await report("participantLeft", tutor);
    await passMinutes(9);

    await vi.waitFor(() => enter(tutor), WAIT);
    await passMinutes(10);
    await runJobs();

    expect(await listPresent()).toEqual(["mia", "tutor"]);
    expect(await readSession()).toMatchObject({ tutorLeftAt: null, endedAt: null });
    expect(events).toContain("call.tutorReturned");
  });

  it("gives the full time again to a tutor who is just coming back", async () => {
    await enterAsSeen(tutor);
    await drop(tutor);
    await report("participantLeft", tutor);
    await passMinutes(9);

    await as(tutor).join(input());
    await passMinutes(2);
    await runJobs();
    expect((await readSession()).endedAt).toBeNull();

    await passMinutes(8);
    await runJobs();
    expect((await readSession()).endedAt).not.toBeNull();
  });

  it("does not believe a late report about a tutor who is in the call", async () => {
    await enterAsSeen(tutor);

    await report("participantLeft", tutor);
    await report("participantLeft", mia);

    expect((await readSession()).tutorLeftAt).toBeNull();
    expect(events).not.toContain("call.tutorLeft");
  });

  it("closes a call whose tutor never connected", async () => {
    await as(tutor).join(input());
    expect((await as(mia).get(input())).closesWithoutTutorAt).toBeNull();

    await passMinutes(10);
    await runJobs();

    expect((await readSession()).endedAt).not.toBeNull();
  });

  it("closes a room that was opened again after the call ended, but not a room of another app", async () => {
    await enterAsSeen(tutor);
    await as(tutor).end(input());
    await runJobs();
    const { id } = await readSession();
    const foreign = randomUUID();
    for (const name of [id, foreign]) {
      await video.ensureRoom({ name, maxParticipants: 2, emptyTimeoutSeconds: 60 });
      await sendVideoEvent({ type: "participantJoined", room: name, identity: mia.userId });
    }

    const rooms = await video.listRooms();
    expect(rooms).not.toContain(id);
    expect(rooms).toContain(foreign);
    await video.closeRoom(foreign);
  });
});
