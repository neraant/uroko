import { randomUUID } from "node:crypto";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { CallErrorCode } from "@workspace/contract/call/call.error-code";
import { userTable } from "@workspace/database/schema/auth.schema";
import { callSessionTable } from "@workspace/database/schema/call.schema";
import { groupMemberTable } from "@workspace/database/schema/group.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import {
  admin,
  createActor,
  createCallFixture,
  GROUP_ID,
  leo,
  mia,
  MIA_CARD,
  otherTutor,
  stranger,
  tutor,
  WAIT,
} from "#src/app/call.testing";

describe("moderating a call", { timeout: 20_000 }, () => {
  const { video, as, input, seat, connect, enter, listPresent, publish, runJobs, sendVideoEvent, getDb } =
    createCallFixture();

  it("removes a student at once and keeps them out until the tutor lets them back", async () => {
    await enter(tutor);
    await enter(mia);
    await enter(leo);

    await as(tutor).remove(seat(mia));

    await vi.waitFor(async () => expect(await listPresent()).toEqual(["leo", "tutor"]), WAIT);
    expect(await as(tutor).listRemoved(input())).toEqual([{ userId: "mia", name: "mia" }]);
    expect((await as(mia).get(input())).status).toBe("removed");
    await expect(as(mia).join(input())).rejects.toMatchObject({ data: { code: CallErrorCode.NotOpen } });
    expect((await as(leo).get(input())).status).toBe("open");

    await as(tutor).letBack(seat(mia));

    expect(await as(tutor).listRemoved(input())).toEqual([]);
    await vi.waitFor(() => enter(mia), WAIT);
    expect(await listPresent()).toEqual(["leo", "mia", "tutor"]);
  });

  it("lets only the lesson's tutor and an admin moderate, and only the lesson's students", async () => {
    await enter(tutor);
    await enter(mia);
    const actions = ["mute", "remove", "letBack"] as const;

    for (const action of actions) {
      await expect(as(leo)[action](seat(mia))).rejects.toMatchObject({ data: { code: CallErrorCode.NotModerator } });
      await expect(as(otherTutor)[action](seat(mia))).rejects.toMatchObject({ data: { code: CallErrorCode.NotFound } });
      for (const target of [tutor, admin, stranger, createActor("nobody", UserRole.Student)]) {
        await expect(as(admin, tutor)[action](seat(target))).rejects.toMatchObject({
          data: { code: CallErrorCode.ParticipantNotFound },
        });
      }
    }
    await expect(as(leo).listRemoved(input())).rejects.toMatchObject({ data: { code: CallErrorCode.NotModerator } });
    expect(await listPresent()).toEqual(["mia", "tutor"]);

    await as(admin, mia).mute(seat(mia));
    await as(admin, tutor).remove(seat(mia));
    await vi.waitFor(async () => expect(await listPresent()).toEqual(["tutor"]), WAIT);
  });

  it.each([
    {
      reason: "is disconnected from the tutor",
      revoke: async () => {
        await getDb().update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, MIA_CARD));
        await publish({ type: "student.disconnected", actorId: null, studentId: MIA_CARD });
      },
    },
    {
      reason: "leaves the group",
      revoke: async () => {
        await getDb().delete(groupMemberTable).where(eq(groupMemberTable.studentId, MIA_CARD));
        await publish({ type: "group.memberRemoved", actorId: null, groupId: GROUP_ID, studentId: MIA_CARD });
      },
    },
    {
      reason: "is blocked",
      revoke: async () => {
        await getDb().update(userTable).set({ banned: true }).where(eq(userTable.id, mia.userId));
        await publish({ type: "user.blocked", actorId: null, userId: mia.userId });
      },
    },
  ])("closes the call for a student who $reason, also for a token issued before", async ({ revoke }) => {
    await enter(tutor);
    await enter(leo);
    await enter(mia);
    const { token: unusedToken } = await as(mia).join(input());
    const [session] = await getDb().select({ id: callSessionTable.id }).from(callSessionTable);
    const room = session?.id ?? "";

    await revoke();
    await runJobs();

    await vi.waitFor(async () => expect(await listPresent()).toEqual(["leo", "tutor"]), WAIT);
    await expect(connect(unusedToken)).rejects.toBeDefined();

    await vi.waitFor(
      async () => connect(await video.signToken({ room, identity: mia.userId, name: "Mia", expiresInSeconds: 60 })),
      WAIT,
    );
    await sendVideoEvent({ type: "participantJoined", room, identity: mia.userId });
    await vi.waitFor(async () => expect(await listPresent()).toEqual(["leo", "tutor"]), WAIT);
  });

  it("leaves people with access and rooms of other apps alone when somebody joins", async () => {
    const foreignRoom = randomUUID();
    await video.ensureRoom({ name: foreignRoom, maxParticipants: 2, emptyTimeoutSeconds: 60 });
    await connect(await video.signToken({ room: foreignRoom, identity: "guest", name: "Guest", expiresInSeconds: 60 }));
    await enter(tutor);
    await enter(mia);
    const { token } = await as(admin, tutor).join(input());
    await connect(token);
    const [session] = await getDb().select({ id: callSessionTable.id }).from(callSessionTable);

    for (const { userId } of [tutor, mia, admin]) {
      await sendVideoEvent({ type: "participantJoined", room: session?.id ?? "", identity: userId });
    }
    await sendVideoEvent({ type: "participantJoined", room: foreignRoom, identity: "guest" });

    expect(await listPresent()).toEqual(["admin", "mia", "tutor"]);
    expect(await video.listParticipants(foreignRoom)).toHaveLength(1);
    await video.closeRoom(foreignRoom);
  });
});
