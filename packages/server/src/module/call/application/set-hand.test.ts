import { CallErrorCode } from "@workspace/contract/call/call.error-code";
import { RoomServiceClient } from "livekit-server-sdk";
import { describe, expect, it, vi } from "vitest";
import { admin, createCallFixture, leo, mia, otherTutor, stranger, tutor, WAIT } from "#src/app/call.testing";

describe("raising a hand", { timeout: 20_000 }, () => {
  const { as, input, seat, enter, readSession } = createCallFixture();
  const rooms = new RoomServiceClient("http://localhost:7880", "devkey", "secret");

  async function readAttributes({ userId }: typeof mia): Promise<Record<string, string>> {
    return (await rooms.getParticipant((await readSession()).id, userId)).attributes;
  }

  it("shows the time of raising to everyone, and the student or the tutor lowers the hand", async () => {
    await enter(tutor);
    await enter(mia);

    for (const lower of [
      () => as(mia).setHand({ ...input(), isRaised: false }),
      () => as(tutor).lowerHand(seat(mia)),
      () => as(admin, tutor).lowerHand(seat(mia)),
    ]) {
      const before = Date.now();
      await as(mia).setHand({ ...input(), isRaised: true });
      await vi.waitFor(async () => expect(await readAttributes(mia)).toHaveProperty("handRaisedAt"), WAIT);
      const { role, handRaisedAt } = await readAttributes(mia);
      expect(role).toBe("student");
      expect(Date.parse(handRaisedAt ?? "")).toBeGreaterThanOrEqual(before);

      await lower();
      await vi.waitFor(async () => expect(await readAttributes(mia)).not.toHaveProperty("handRaisedAt"), WAIT);
    }
  });

  it("is only for students of a running call, and only the tutor lowers another hand", async () => {
    const raise = (actor: typeof mia, workspace = actor) =>
      as(actor, workspace).setHand({ ...input(), isRaised: true });
    await expect(raise(mia)).rejects.toMatchObject({ data: { code: CallErrorCode.NotOpen } });
    await enter(tutor);
    await enter(mia);

    await expect(raise(tutor)).rejects.toMatchObject({ data: { code: CallErrorCode.NotStudent } });
    await expect(raise(admin, mia)).rejects.toMatchObject({ data: { code: CallErrorCode.NotStudent } });
    await expect(raise(stranger)).rejects.toMatchObject({ data: { code: CallErrorCode.NotFound } });
    await expect(as(leo).lowerHand(seat(mia))).rejects.toMatchObject({ data: { code: CallErrorCode.NotModerator } });
    await expect(as(otherTutor).lowerHand(seat(mia))).rejects.toMatchObject({ data: { code: CallErrorCode.NotFound } });
    await expect(as(tutor).lowerHand(seat(stranger))).rejects.toMatchObject({
      data: { code: CallErrorCode.ParticipantNotFound },
    });

    await as(tutor).remove(seat(mia));
    await expect(raise(mia)).rejects.toMatchObject({ data: { code: CallErrorCode.NotOpen } });
  });
});
