import { randomUUID } from "node:crypto";
import { createRouterClient } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { CallErrorCode } from "@workspace/contract/call/call.error-code";
import type { TransactionType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { callSessionTable } from "@workspace/database/schema/call.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { createCallModule } from "#src/module/call/call.api";
import { createOutboxModule } from "#src/module/outbox/outbox.api";
import type { AppEventType } from "#src/shared/event/app.event";
import { createTransactionalEventBus } from "#src/shared/event/event.bus";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevRealtime } from "#src/shared/service/realtime/realtime.dev.adapter";
import { createDevVideo } from "#src/shared/service/video/video.dev.adapter";

const MINUTE_MS = 60_000;
const WAIT = { timeout: 8_000, interval: 100 };

const createActor = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: userId,
  role,
});
const tutor = createActor("tutor", UserRole.Tutor);
const otherTutor = createActor("other-tutor", UserRole.Tutor);
const mia = createActor("mia", UserRole.Student);
const leo = createActor("leo", UserRole.Student);
const stranger = createActor("stranger", UserRole.Student);
const admin = createActor("admin", UserRole.Admin);
const MIA_CARD = randomUUID();
const LEO_CARD = randomUUID();
const GROUP_ID = randomUUID();

describe("moderating a call", { timeout: 20_000 }, () => {
  const logger = createLogger("silent");
  const video = createDevVideo(logger);
  const realtime = createDevRealtime(logger);
  const bus = createTransactionalEventBus<TransactionType>();
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let call: ReturnType<typeof createCallModule>;
  let runJobs: () => Promise<void>;
  let lessonId: string;
  let sockets: WebSocket[];

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    const outbox = createOutboxModule({ db, logger, job: { wake: () => Promise.resolve() } });
    const { modules } = createTestApp(db);
    call = createCallModule({ db, services: { video, realtime }, outbox: outbox.api, modules: () => modules });
    outbox.register([call]);
    bus.subscribe(call.events);
    runJobs = outbox.jobs.outbox;
    await db.insert(userTable).values(
      [tutor, otherTutor, mia, leo, stranger, admin].map(({ userId, email, name, role }) => ({
        id: userId,
        email,
        name,
        role,
      })),
    );
  });

  beforeEach(async () => {
    const { db } = database;
    sockets = [];
    await db.delete(lessonTable);
    await db.delete(groupTable);
    await db.delete(studentTable);
    await db.update(userTable).set({ banned: false });
    await db.insert(studentTable).values([
      { id: MIA_CARD, tutorId: tutor.userId, userId: mia.userId, name: "Mia", currency: "EUR" },
      { id: LEO_CARD, tutorId: tutor.userId, userId: leo.userId, name: "Leo", currency: "EUR" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: GROUP_ID, tutorId: tutor.userId, name: "A2", lessonPrice: 0, currency: "EUR" });
    await db
      .insert(groupMemberTable)
      .values([MIA_CARD, LEO_CARD].map((studentId) => ({ groupId: GROUP_ID, studentId })));
    lessonId = randomUUID();
    const startsAt = new Date(Date.now() + 5 * MINUTE_MS);
    await db.insert(lessonTable).values({
      id: lessonId,
      tutorId: tutor.userId,
      groupId: GROUP_ID,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 60 * MINUTE_MS),
      format: "uroko",
    });
    await db
      .insert(lessonParticipantTable)
      .values([MIA_CARD, LEO_CARD].map((studentId) => ({ lessonId, studentId, price: 0, currency: "EUR" as const })));
  });

  afterEach(async () => {
    sockets.forEach((socket) => socket.close());
    const sessions = await database.db.select({ id: callSessionTable.id }).from(callSessionTable);
    await Promise.all(sessions.map(({ id }) => video.closeRoom(id)));
  });

  afterAll(async () => {
    await database.drop();
  });

  const as = (actor: ActorType, workspace = actor) =>
    createRouterClient(call.router, {
      context: { headers: new Headers(), logger, openScope: () => Promise.resolve({ actor, workspace }) },
    });
  const input = () => ({ id: lessonId });
  const seat = ({ userId }: ActorType) => ({ id: lessonId, userId });

  async function connect(token: string): Promise<void> {
    const socket = new WebSocket(`${video.serverUrl}/rtc?access_token=${token}&protocol=15`);
    sockets.push(socket);
    await new Promise((resolve, reject) => {
      socket.addEventListener("message", resolve);
      socket.addEventListener("close", reject);
    });
  }

  async function enter(actor: ActorType): Promise<string> {
    const { token } = await as(actor).join(input());
    await connect(token);
    return token;
  }

  async function listPresent(): Promise<string[]> {
    const [session] = await database.db.select({ id: callSessionTable.id }).from(callSessionTable);
    const participants = await video.listParticipants(session?.id ?? "");
    return participants.map(({ identity }) => identity).sort();
  }

  const publish = (event: AppEventType) => database.db.transaction((tx) => bus.publish(tx, event));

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
        await database.db.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, MIA_CARD));
        await publish({ type: "student.disconnected", actorId: null, studentId: MIA_CARD });
      },
    },
    {
      reason: "leaves the group",
      revoke: async () => {
        await database.db.delete(groupMemberTable).where(eq(groupMemberTable.studentId, MIA_CARD));
        await publish({ type: "group.memberRemoved", actorId: null, groupId: GROUP_ID, studentId: MIA_CARD });
      },
    },
    {
      reason: "is blocked",
      revoke: async () => {
        await database.db.update(userTable).set({ banned: true }).where(eq(userTable.id, mia.userId));
        await publish({ type: "user.blocked", actorId: null, userId: mia.userId });
      },
    },
  ])("closes the call for a student who $reason, also for a token issued before", async ({ revoke }) => {
    await enter(tutor);
    await enter(leo);
    await enter(mia);
    const { token: unusedToken } = await as(mia).join(input());
    const [session] = await database.db.select({ id: callSessionTable.id }).from(callSessionTable);
    const room = session?.id ?? "";

    await revoke();
    await runJobs();

    await vi.waitFor(async () => expect(await listPresent()).toEqual(["leo", "tutor"]), WAIT);
    await expect(connect(unusedToken)).rejects.toBeDefined();

    await vi.waitFor(
      async () => connect(await video.signToken({ room, identity: mia.userId, name: "Mia", expiresInSeconds: 60 })),
      WAIT,
    );
    await call.api.handleVideoEvent({ type: "participantJoined", room, identity: mia.userId });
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
    const [session] = await database.db.select({ id: callSessionTable.id }).from(callSessionTable);

    for (const { userId } of [tutor, mia, admin]) {
      await call.api.handleVideoEvent({ type: "participantJoined", room: session?.id ?? "", identity: userId });
    }
    await call.api.handleVideoEvent({ type: "participantJoined", room: foreignRoom, identity: "guest" });

    expect(await listPresent()).toEqual(["admin", "mia", "tutor"]);
    expect(await video.listParticipants(foreignRoom)).toHaveLength(1);
    await video.closeRoom(foreignRoom);
  });
});
