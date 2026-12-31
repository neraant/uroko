import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { CallErrorCode } from "@workspace/contract/call/call.error-code";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { callSessionTable } from "@workspace/database/schema/call.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { TokenVerifier } from "livekit-server-sdk";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { CallLifecycle } from "#src/module/call/application/call-lifecycle";
import { GetCallUseCase } from "#src/module/call/application/get-call.use-case";
import { JoinCallUseCase } from "#src/module/call/application/join-call.use-case";
import { CallRemovalDrizzleRepository } from "#src/module/call/infrastructure/call-removal.drizzle.repository";
import { CallSessionDrizzleRepository } from "#src/module/call/infrastructure/call-session.drizzle.repository";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevRealtime } from "#src/shared/service/realtime/realtime.dev.adapter";
import { createDevVideo } from "#src/shared/service/video/video.dev.adapter";
import { createLiveKitVideo } from "#src/shared/service/video/video.livekit.adapter";
import type { VideoPortType } from "#src/shared/service/video/video.port";

const MINUTE_MS = 60_000;

const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const otherTutor: ActorType = { userId: "tutor-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const mia: ActorType = { userId: "mia", email: "mia@example.com", name: "Mia", role: UserRole.Student };
const leo: ActorType = { userId: "leo", email: "leo@example.com", name: "Leo", role: UserRole.Student };
const admin: ActorType = { userId: "admin-1", email: "admin@example.com", name: "Admin", role: UserRole.Admin };
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });

describe("joining a call", () => {
  const logger = createLogger("silent");
  const video = createDevVideo(logger);
  const realtime = createDevRealtime(logger);
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let getCall: GetCallUseCase;
  let joinCall: JoinCallUseCase;
  let miaId: string;
  let groupId: string;

  function createJoinCall(videoPort: VideoPortType): JoinCallUseCase {
    const sessions = new CallSessionDrizzleRepository(database.db);
    const lifecycle = new CallLifecycle({
      transaction: (work) =>
        database.db.transaction((tx) =>
          work({ sessions: new CallSessionDrizzleRepository(tx), outbox: { add: () => Promise.resolve() } }),
        ),
      sessions,
      video: videoPort,
      realtime,
    });
    return new JoinCallUseCase({ getCall, sessions, lifecycle, video: videoPort });
  }

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    const lesson = createTestApp(db).modules.lesson;
    getCall = new GetCallUseCase(
      new CallSessionDrizzleRepository(db),
      new CallRemovalDrizzleRepository(db),
      lesson.api,
    );
    joinCall = createJoinCall(video);
    await db.insert(userTable).values(
      [tutor, otherTutor, mia, leo, admin].map(({ userId, email, name, role }) => ({
        id: userId,
        email,
        name,
        role,
      })),
    );
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(lessonTable);
    await db.delete(groupTable);
    await db.delete(studentTable);
    miaId = randomUUID();
    groupId = randomUUID();
    await db.insert(studentTable).values([
      { id: miaId, tutorId: tutor.userId, userId: mia.userId, name: "Mia", currency: "EUR" },
      { id: randomUUID(), tutorId: tutor.userId, userId: leo.userId, name: "Leo", currency: "EUR" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: groupId, tutorId: tutor.userId, name: "A2", lessonPrice: 0, currency: "EUR" });
    await db.insert(groupMemberTable).values({ groupId, studentId: miaId });
  });

  afterAll(async () => {
    const sessions = await database.db.select({ id: callSessionTable.id }).from(callSessionTable);
    await Promise.all(sessions.map(({ id }) => video.closeRoom(id)));
    await database.drop();
  });

  type LessonOptionsType = Partial<Pick<typeof lessonTable.$inferInsert, "format" | "status" | "groupId">> & {
    startsInMinutes?: number;
  };

  async function addLesson({ startsInMinutes = 5, ...options }: LessonOptionsType = {}): Promise<{ id: string }> {
    const id = randomUUID();
    const startsAt = new Date(Date.now() + startsInMinutes * MINUTE_MS);
    await database.db.insert(lessonTable).values({
      id,
      tutorId: tutor.userId,
      studentId: options.groupId ? null : miaId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 60 * MINUTE_MS),
      format: "uroko",
      ...options,
    });
    await database.db
      .insert(lessonParticipantTable)
      .values({ lessonId: id, studentId: miaId, price: 0, currency: "EUR" });
    return { id };
  }

  async function join(scope: ScopeType, lesson: { id: string }) {
    const { token } = await joinCall.execute(scope, lesson);
    const { sub, name, video: grant, attributes } = await new TokenVerifier("devkey", "secret").verify(token);
    return { identity: sub, name, room: grant?.room, role: attributes?.role };
  }

  const readStatus = async (scope: ScopeType, lesson: { id: string }) => (await getCall.execute(scope, lesson)).status;

  it("keeps a student waiting until the tutor joins, then lets them into the same room", async () => {
    const lesson = await addLesson();
    const events: unknown[] = [];
    await realtime.subscribe({
      channel: `lesson:${lesson.id}`,
      onEvent: (_, event) => events.push(event),
      onInterrupted: () => {},
    });

    expect(await readStatus(toScope(mia), lesson)).toBe("waiting");
    await expect(joinCall.execute(toScope(mia), lesson)).rejects.toMatchObject({ code: CallErrorCode.NotOpen });

    const tutorSeat = await join(toScope(tutor), lesson);
    expect(events).toEqual([{ type: "call.started" }]);
    expect(await readStatus(toScope(mia), lesson)).toBe("open");
    expect(await join(toScope(mia), lesson)).toEqual({
      identity: mia.userId,
      name: "Mia",
      room: tutorSeat.room,
      role: "student",
    });
    expect(events).toHaveLength(1);
  });

  it("opens joining to a student 10 minutes before the start and to the tutor earlier", async () => {
    const soon = await addLesson({ startsInMinutes: 9 });
    const later = await addLesson({ startsInMinutes: 11 });

    expect(await readStatus(toScope(mia), soon)).toBe("waiting");
    await join(toScope(tutor), later);

    expect(await readStatus(toScope(mia), later)).toBe("early");
    await expect(joinCall.execute(toScope(mia), later)).rejects.toMatchObject({ code: CallErrorCode.NotOpen });
  });

  it("refuses outsiders, archived students and removed group members like a missing lesson", async () => {
    const lesson = await addLesson();
    const groupLesson = await addLesson({ groupId });
    await join(toScope(tutor), lesson);
    await join(toScope(tutor), groupLesson);
    const refused = { code: CallErrorCode.NotFound };

    for (const outsider of [otherTutor, leo, admin]) {
      await expect(joinCall.execute(toScope(outsider), lesson)).rejects.toMatchObject(refused);
      await expect(getCall.execute(toScope(outsider), lesson)).rejects.toMatchObject(refused);
    }
    await expect(joinCall.execute(toScope(tutor), { id: randomUUID() })).rejects.toMatchObject(refused);

    await database.db.delete(groupMemberTable);
    await expect(joinCall.execute(toScope(mia), groupLesson)).rejects.toMatchObject(refused);

    await database.db.update(studentTable).set({ archivedAt: new Date() }).where(eq(studentTable.id, miaId));
    await expect(joinCall.execute(toScope(mia), lesson)).rejects.toMatchObject(refused);
  });

  it("lets an admin in under their own name, but not start the call", async () => {
    const lesson = await addLesson();

    await expect(joinCall.execute(toScope(admin, tutor), lesson)).rejects.toMatchObject({
      code: CallErrorCode.NotOpen,
    });
    await join(toScope(tutor), lesson);

    expect(await join(toScope(admin, tutor), lesson)).toMatchObject({ identity: admin.userId, role: "admin" });
  });

  it("starts one call when the tutor joins from two devices at once", async () => {
    const lesson = await addLesson();

    const seats = await Promise.all([join(toScope(tutor), lesson), join(toScope(tutor), lesson)]);

    expect(new Set(seats.map(({ room }) => room)).size).toBe(1);
  });

  it("closes a finished lesson, but lets people return to a call that still goes on", async () => {
    const finished = await addLesson({ startsInMinutes: -61, status: "completed" });
    const running = await addLesson({ startsInMinutes: -59 });
    await join(toScope(tutor), running);
    await database.db
      .update(lessonTable)
      .set({ status: "completed", endsAt: new Date() })
      .where(eq(lessonTable.id, running.id));

    expect(await readStatus(toScope(tutor), finished)).toBe("ended");
    await expect(joinCall.execute(toScope(tutor), finished)).rejects.toMatchObject({ code: CallErrorCode.NotOpen });
    expect(await readStatus(toScope(mia), running)).toBe("open");
  });

  it("does not open a call for a cancelled lesson or one outside Uroko", async () => {
    const cancelled = await addLesson({ status: "cancelled" });
    const inPerson = await addLesson({ format: "in_person" });

    expect(await readStatus(toScope(tutor), cancelled)).toBe("cancelled");
    expect(await readStatus(toScope(tutor), inPerson)).toBe("elsewhere");
  });

  it("does not start the call while the video service is unavailable", async () => {
    const lesson = await addLesson();
    const brokenVideo = createLiveKitVideo({ url: "ws://localhost:1", apiKey: "devkey", apiSecret: "secret", logger });

    await expect(createJoinCall(brokenVideo).execute(toScope(tutor), lesson)).rejects.toMatchObject({
      code: CallErrorCode.VideoUnavailable,
    });
    expect(await readStatus(toScope(mia), lesson)).toBe("waiting");
  });
});
