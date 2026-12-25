import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import type { TransactionType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { googleConnectionTable, googleEventTable } from "@workspace/database/schema/google.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import { outboxTable } from "@workspace/database/schema/outbox.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { and, eq, isNull } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createGoogleModule } from "#src/module/google/google.api";
import { GoogleConnectionDrizzleRepository } from "#src/module/google/infrastructure/google-connection.drizzle.repository";
import { createSecretBox } from "#src/module/google/infrastructure/secret-box";
import { createGroupModule } from "#src/module/group/group.api";
import { createLessonModule } from "#src/module/lesson/lesson.api";
import { createOutboxModule } from "#src/module/outbox/outbox.api";
import { createProfileModule } from "#src/module/profile/profile.api";
import { createStudentModule } from "#src/module/student/student.api";
import { createTransactionalEventBus } from "#src/shared/event/event.bus";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevGoogle } from "#src/shared/service/google/google.dev.adapter";
import { GoogleCalendarUnavailableError, type GooglePortType } from "#src/shared/service/google/google.port";

const BASE_URL = "http://localhost:3000";
const SECRET = "secret-of-at-least-32-characters!";
const EMAIL = "ada@gmail.example";
const HOUR = 60 * 60_000;
const isWaiting = and(isNull(outboxTable.completedAt), isNull(outboxTable.failedAt));

const ada: ActorType = { userId: "ada", email: "ada@example.com", name: "Ada", role: UserRole.Tutor };

describe("google lesson sync", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let dataDir: string;
  let studentId: string;
  let devGoogle: ReturnType<typeof createDevGoogle>;
  let google: GooglePortType;
  let app: ReturnType<typeof createModules>;

  beforeAll(async () => {
    database = await createTestDatabase();
    await database.db.insert(userTable).values({ id: ada.userId, email: ada.email, name: ada.name, role: ada.role });
    studentId = randomUUID();
    await database.db.insert(studentTable).values({ id: studentId, tutorId: ada.userId, name: "Mia", currency: "EUR" });
  });

  afterAll(async () => {
    await database.drop();
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(googleEventTable);
    await db.delete(googleConnectionTable);
    await db.delete(lessonTable);
    await db.delete(outboxTable);
    dataDir = await mkdtemp(join(tmpdir(), "google-"));
    devGoogle = createDevGoogle({ dataDir, baseUrl: BASE_URL });
    google = { ...devGoogle };
    app = createModules();
    return () => rm(dataDir, { recursive: true });
  });

  function createModules() {
    const { db } = database;
    const logger = createLogger("silent");
    const outbox = createOutboxModule({ db, logger, job: { wake: () => Promise.resolve() } });
    const student = createStudentModule({ db });
    const group = createGroupModule({ db, modules: () => ({ student }) });
    const module = createGoogleModule({
      db,
      logger,
      services: { google },
      config: { secret: SECRET, baseUrl: BASE_URL },
      outbox: outbox.api,
      modules: () => ({
        student,
        group,
        lesson: createLessonModule({ db, modules: () => ({ student, group }) }),
        profile: createProfileModule({ db }),
      }),
    });
    outbox.register([module]);
    const bus = createTransactionalEventBus<TransactionType>();
    bus.subscribe(module.events);
    return { module, bus, jobs: outbox.jobs };
  }

  async function runJobs(): Promise<void> {
    while ((await database.db.$count(outboxTable, isWaiting)) > 0) {
      await app.jobs.longOutbox();
      await app.jobs.outbox();
    }
  }

  const connections = () => new GoogleConnectionDrizzleRepository(database.db, createSecretBox(SECRET));

  async function connect(calendarId = "primary"): Promise<void> {
    const consent = { email: EMAIL, isCalendarGranted: true };
    const redirectUri = `${BASE_URL}/api/google/callback`;
    const answer = new URL(devGoogle.dev.answerConsent({ redirectUri, state: "", consent }));
    const code = answer.searchParams.get("code") ?? "";
    const { accessToken, expiresAt, refreshToken } = await devGoogle.exchangeCode({
      purpose: "calendar",
      code,
      redirectUri,
    });
    const access = { accessToken, expiresAt };
    await connections().save({
      userId: ada.userId,
      email: EMAIL,
      refreshToken: refreshToken ?? "",
      access,
      calendarId,
    });
  }

  const syncEverything = async (): Promise<void> => {
    await outboxAdd("google.syncAll", { tutorId: ada.userId });
    await runJobs();
  };

  const outboxAdd = (kind: string, data: object) =>
    database.db.insert(outboxTable).values({ id: randomUUID(), kind, data, runAt: new Date() });

  async function addLesson(startsInHours: number, topic: string): Promise<string> {
    const id = randomUUID();
    const startsAt = new Date(Date.now() + startsInHours * HOUR);
    await database.db.insert(lessonTable).values({
      id,
      tutorId: ada.userId,
      studentId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + HOUR),
      format: "uroko",
      topic,
    });
    return id;
  }

  const changeLesson = (id: string, changes: Partial<typeof lessonTable.$inferInsert>) =>
    database.db.transaction(async (tx) => {
      await tx.update(lessonTable).set(changes).where(eq(lessonTable.id, id));
      const type = changes.status === "cancelled" ? "lesson.cancelled" : "lesson.changed";
      await app.bus.publish(tx, { type, actorId: ada.userId, lessonId: id });
    });

  async function listEvents(): Promise<string[]> {
    const account = (await devGoogle.dev.listAccounts()).find(({ email }) => email === EMAIL);
    return (account?.events ?? []).map(({ title, calendarName }) => `${calendarName}: ${title}`).sort();
  }

  it("adds all upcoming lessons after connecting, and leaves out past and cancelled ones", async () => {
    await connect();
    await addLesson(1, "Verbs");
    await addLesson(24 * 200, "Nouns");
    await addLesson(-48, "Past");
    await changeLesson(await addLesson(5, "Off"), { status: "cancelled" });

    await syncEverything();

    expect(await listEvents()).toEqual(["Main: Mia · Nouns", "Main: Mia · Verbs"]);
  });

  it("adds more lessons than fit into one run", async () => {
    await connect();
    await Promise.all(Array.from({ length: 60 }, (_, index) => addLesson(index + 1, `Lesson ${index}`)));

    await syncEverything();

    expect(await listEvents()).toHaveLength(60);
  });

  it("moves and deletes the event together with the lesson, whatever was changed in Google", async () => {
    await connect();
    const id = await addLesson(1, "Verbs");
    await changeLesson(id, { status: "scheduled" });
    await runJobs();
    const startsAt = new Date(Date.now() + 30 * HOUR);

    await changeLesson(id, { topic: "Nouns", startsAt, endsAt: new Date(startsAt.getTime() + HOUR) });
    await runJobs();
    const [event] = (await devGoogle.dev.listAccounts())[0]?.events ?? [];
    expect(event).toMatchObject({ title: "Mia · Nouns", startsAt });
    expect(await listEvents()).toHaveLength(1);

    await changeLesson(id, { status: "cancelled" });
    await runJobs();
    expect(await listEvents()).toEqual([]);
  });

  it("catches up after reconnecting: missed changes come once, cancelled lessons go away", async () => {
    await connect();
    const moved = await addLesson(1, "Verbs");
    const cancelled = await addLesson(2, "Nouns");
    await syncEverything();
    await devGoogle.revoke(EMAIL);

    await changeLesson(moved, { topic: "Tenses" });
    await runJobs();
    expect(await connections().find(ada.userId)).toMatchObject({ status: "reconnect_needed" });
    await changeLesson(cancelled, { status: "cancelled" });
    await addLesson(3, "New");
    await runJobs();
    expect(await listEvents()).toEqual(["Main: Mia · Nouns", "Main: Mia · Verbs"]);

    await connect();
    await database.db.update(googleEventTable).set({ syncedAt: null });
    await syncEverything();
    expect(await listEvents()).toEqual(["Main: Mia · New", "Main: Mia · Tenses"]);
  });

  it("moves the events when another calendar is chosen", async () => {
    await connect();
    await addLesson(1, "Verbs");
    await syncEverything();

    await connect("lessons");
    await database.db.update(googleEventTable).set({ syncedAt: null });
    await syncEverything();

    expect(await listEvents()).toEqual(["Lessons: Mia · Verbs"]);
  });

  it("asks for another calendar, not for a new connection, when the calendar is unavailable", async () => {
    await connect();
    await addLesson(1, "Verbs");
    google.saveEvent = () => Promise.reject(new GoogleCalendarUnavailableError());
    app = createModules();

    await syncEverything();

    expect(await connections().find(ada.userId)).toMatchObject({ status: "active", calendarId: null });
  });

  it("ends with the newest state when the lesson or the calendar changes during a slow request", async () => {
    await connect();
    const id = await addLesson(1, "Old");
    let isFirst = true;
    google.saveEvent = async (request) => {
      if (isFirst) {
        isFirst = false;
        await changeLesson(id, { topic: "New" });
        await connect("lessons");
        await app.module.outbox["google.syncLesson"].run({ id: "parallel", data: { lessonId: id } });
      }
      return devGoogle.saveEvent(request);
    };
    app = createModules();

    await changeLesson(id, { status: "scheduled" });
    await runJobs();

    expect(await listEvents()).toEqual(["Lessons: Mia · New"]);
  });

  it("does not bring back a lesson that is cancelled during a slow request", async () => {
    await connect();
    const id = await addLesson(1, "Old");
    let isFirst = true;
    google.saveEvent = async (request) => {
      if (isFirst) {
        isFirst = false;
        await changeLesson(id, { status: "cancelled" });
        await app.module.outbox["google.syncLesson"].run({ id: "parallel", data: { lessonId: id } });
      }
      return devGoogle.saveEvent(request);
    };
    app = createModules();

    await changeLesson(id, { status: "scheduled" });
    await runJobs();

    expect(await listEvents()).toEqual([]);
  });

  it("does not hold up other lessons when one of them fails, and repeats it later", async () => {
    await connect();
    await addLesson(1, "Broken");
    await addLesson(2, "Fine");
    google.saveEvent = (request) =>
      request.event.title.includes("Broken") ? Promise.reject(new Error("boom")) : devGoogle.saveEvent(request);
    app = createModules();
    await outboxAdd("google.syncAll", { tutorId: ada.userId });

    await app.jobs.longOutbox();

    expect(await listEvents()).toEqual(["Main: Mia · Fine"]);
    expect(await database.db.$count(outboxTable, isWaiting)).toBe(1);
  });

  it("deletes the event of a lesson that no longer exists", async () => {
    await connect();
    const id = await addLesson(1, "Verbs");
    await syncEverything();
    await database.db.delete(lessonTable).where(eq(lessonTable.id, id));

    await syncEverything();

    expect(await listEvents()).toEqual([]);
  });

  it("adds no work for a tutor without Google", async () => {
    await changeLesson(await addLesson(1, "Verbs"), { status: "scheduled" });
    expect(await database.db.$count(outboxTable)).toBe(0);
  });
});
