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
import { ChooseCalendarUseCase } from "#src/module/google/application/choose-calendar.use-case";
import { GoogleAccess } from "#src/module/google/application/google-access";
import { createGoogleTransaction } from "#src/module/google/infrastructure/google.transaction";
import { createConnectState } from "#src/module/google/infrastructure/sealed-connect-state";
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
  let now: Date;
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
    now = new Date();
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
      clock: () => now,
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
    return { module, bus, outbox: outbox.api, jobs: outbox.jobs };
  }

  async function runJobs(): Promise<void> {
    while ((await database.db.$count(outboxTable, isWaiting)) > 0) {
      await app.jobs.longOutbox();
      await app.jobs.outbox();
    }
  }

  const connections = () => new GoogleConnectionDrizzleRepository(database.db, createSecretBox(SECRET));

  async function connect(): Promise<void> {
    const state = createConnectState(createSecretBox(SECRET)).create(ada.userId);
    const consent = { email: EMAIL, isCalendarGranted: true };
    const redirectUri = `${BASE_URL}/api/google/callback`;
    const answer = new URL(devGoogle.dev.answerConsent({ redirectUri, state, consent }));
    const code = answer.searchParams.get("code");
    expect(await app.module.api.finishConnect(ada, { state, code })).toBe("connected");
  }

  const chooseCalendar = (calendar: string) =>
    new ChooseCalendarUseCase({
      connections: connections(),
      access: new GoogleAccess(connections(), devGoogle),
      google: devGoogle,
      transaction: createGoogleTransaction(database.db, createSecretBox(SECRET), app.outbox),
    }).execute({ actor: ada, workspace: ada }, { calendar });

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
    await addLesson(1, "Verbs");
    await addLesson(24 * 200, "Nouns");
    await addLesson(-48, "Past");
    await changeLesson(await addLesson(5, "Off"), { status: "cancelled" });

    await connect();
    await runJobs();

    expect(await listEvents()).toEqual(["Main: Mia · Nouns", "Main: Mia · Verbs"]);
  });

  it("goes on in a new run when the time of the first one is over", async () => {
    await Promise.all([1, 2, 3].map((hours) => addLesson(hours, `Lesson ${hours}`)));
    google.saveEvent = (request) => {
      now = new Date(now.getTime() + 90_000);
      return devGoogle.saveEvent(request);
    };
    app = createModules();
    await connect();

    await app.jobs.longOutbox();
    expect(await listEvents()).toEqual(["Main: Mia · Lesson 1", "Main: Mia · Lesson 2"]);
    await runJobs();
    expect(await listEvents()).toHaveLength(3);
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
    await runJobs();
    await devGoogle.revoke(EMAIL);

    await changeLesson(moved, { topic: "Tenses" });
    await runJobs();
    expect(await connections().find(ada.userId)).toMatchObject({ status: "reconnect_needed" });
    await changeLesson(cancelled, { status: "cancelled" });
    await addLesson(3, "New");
    await runJobs();
    expect(await listEvents()).toEqual(["Main: Mia · Nouns", "Main: Mia · Verbs"]);

    await connect();
    await runJobs();
    expect(await listEvents()).toEqual(["Main: Mia · New", "Main: Mia · Tenses"]);
  });

  it("moves the events when another calendar is chosen", async () => {
    await connect();
    await addLesson(1, "Verbs");
    await runJobs();
    expect(await listEvents()).toEqual(["Main: Mia · Verbs"]);

    await chooseCalendar("lessons");
    await runJobs();

    expect(await listEvents()).toEqual(["Lessons: Mia · Verbs"]);
  });

  it("asks for another calendar, not for a new connection, when the calendar is unavailable", async () => {
    await connect();
    await addLesson(1, "Verbs");
    google.saveEvent = () => Promise.reject(new GoogleCalendarUnavailableError());
    app = createModules();

    await runJobs();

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
        await chooseCalendar("lessons");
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

  it("does not hold up other lessons when one of them fails, and repeats only that one", async () => {
    await addLesson(1, "Broken");
    await addLesson(2, "Fine");
    google.saveEvent = (request) =>
      request.event.title.includes("Broken") ? Promise.reject(new Error("boom")) : devGoogle.saveEvent(request);
    app = createModules();
    await connect();

    await app.jobs.longOutbox();

    expect(await listEvents()).toEqual(["Main: Mia · Fine"]);
    const waiting = await database.db.select({ kind: outboxTable.kind }).from(outboxTable).where(isWaiting);
    expect(waiting).toEqual([{ kind: "google.syncLesson" }]);
  });

  it("deletes the event of a lesson that no longer exists", async () => {
    await connect();
    const id = await addLesson(1, "Verbs");
    await runJobs();
    await database.db.delete(lessonTable).where(eq(lessonTable.id, id));

    await connect();
    await runJobs();

    expect(await listEvents()).toEqual([]);
  });

  it("adds no work for a tutor without Google", async () => {
    await changeLesson(await addLesson(1, "Verbs"), { status: "scheduled" });
    expect(await database.db.$count(outboxTable)).toBe(0);
  });
});
