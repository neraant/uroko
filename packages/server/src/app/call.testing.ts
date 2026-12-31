import { randomUUID } from "node:crypto";
import { createRouterClient } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import type { TransactionType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { callSessionTable } from "@workspace/database/schema/call.schema";
import { outboxTable } from "@workspace/database/schema/outbox.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq, isNull, sql } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, expect, vi } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { createCallModule } from "#src/module/call/call.api";
import { createOutboxModule } from "#src/module/outbox/outbox.api";
import type { AppEventType } from "#src/shared/event/app.event";
import { createTransactionalEventBus } from "#src/shared/event/event.bus";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevRealtime } from "#src/shared/service/realtime/realtime.dev.adapter";
import { createDevVideo } from "#src/shared/service/video/video.dev.adapter";
import type { VideoEventType } from "#src/shared/service/video/video.port";

const MINUTE_MS = 60_000;
export const WAIT = { timeout: 8_000, interval: 100 };

export const createActor = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: userId,
  role,
});
export const tutor = createActor("tutor", UserRole.Tutor);
export const otherTutor = createActor("other-tutor", UserRole.Tutor);
export const mia = createActor("mia", UserRole.Student);
export const leo = createActor("leo", UserRole.Student);
export const stranger = createActor("stranger", UserRole.Student);
export const admin = createActor("admin", UserRole.Admin);
export const MIA_CARD = randomUUID();
const LEO_CARD = randomUUID();
export const GROUP_ID = randomUUID();

export function createCallFixture() {
  const logger = createLogger("silent");
  const video = createDevVideo(logger);
  const realtime = createDevRealtime(logger);
  const bus = createTransactionalEventBus<TransactionType>();
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let call: ReturnType<typeof createCallModule>;
  let jobs: ReturnType<typeof createOutboxModule>["jobs"];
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
    jobs = outbox.jobs;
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
    await db.delete(outboxTable);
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

  async function readSession() {
    const [session] = await database.db
      .select()
      .from(callSessionTable)
      .where(eq(callSessionTable.lessonId, lessonId))
      .orderBy(sql`${callSessionTable.startedAt} DESC`);
    if (!session) {
      throw new Error("The lesson has no call");
    }
    return session;
  }

  async function drop({ userId }: ActorType): Promise<void> {
    await video.removeParticipant({ room: (await readSession()).id, identity: userId });
    await vi.waitFor(async () => expect(await listPresent()).not.toContain(userId), WAIT);
  }

  async function passMinutes(minutes: number): Promise<void> {
    const shift = sql`${minutes} * interval '1 minute'`;
    await database.db.update(callSessionTable).set({
      startedAt: sql`${callSessionTable.startedAt} - ${shift}`,
      tutorLeftAt: sql`${callSessionTable.tutorLeftAt} - ${shift}`,
      endedAt: sql`${callSessionTable.endedAt} - ${shift}`,
    });
    await database.db
      .update(outboxTable)
      .set({ runAt: sql`${outboxTable.runAt} - ${shift}` })
      .where(isNull(outboxTable.completedAt));
  }

  return {
    video,
    realtime,
    as,
    input,
    seat,
    connect,
    enter,
    drop,
    listPresent,
    readSession,
    passMinutes,
    publish,
    getDb: () => database.db,
    sendVideoEvent: (event: VideoEventType) => call.api.handleVideoEvent(event),
    runJobs: () => jobs.outbox(),
    runSweep: () => jobs.sweep(),
  };
}
