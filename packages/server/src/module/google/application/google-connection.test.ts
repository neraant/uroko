import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { GoogleErrorCode } from "@workspace/contract/google/google.error-code";
import { userTable } from "@workspace/database/schema/auth.schema";
import { googleConnectionTable } from "@workspace/database/schema/google.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ChooseCalendarUseCase } from "#src/module/google/application/choose-calendar.use-case";
import { DisconnectUseCase } from "#src/module/google/application/disconnect.use-case";
import { FinishConnectUseCase } from "#src/module/google/application/finish-connect.use-case";
import { GetConnectionUseCase } from "#src/module/google/application/get-connection.use-case";
import { GoogleAccess } from "#src/module/google/application/google-access";
import { ListCalendarsUseCase } from "#src/module/google/application/list-calendars.use-case";
import type { GoogleTransactionType } from "#src/module/google/application/port/google.port";
import { StartConnectUseCase } from "#src/module/google/application/start-connect.use-case";
import { GoogleConnectionDrizzleRepository } from "#src/module/google/infrastructure/google-connection.drizzle.repository";
import { GoogleEventDrizzleRepository } from "#src/module/google/infrastructure/google-event.drizzle.repository";
import { createConnectState } from "#src/module/google/infrastructure/sealed-connect-state";
import { createSecretBox } from "#src/module/google/infrastructure/secret-box";
import { createOutboxModule } from "#src/module/outbox/outbox.api";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevGoogle } from "#src/shared/service/google/google.dev.adapter";

const BASE_URL = "http://localhost:3000";
const REDIRECT_URI = `${BASE_URL}/api/google/callback`;
const EMAIL = "ada@gmail.example";

const createUser = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  role,
  email: `${userId}@example.com`,
  name: userId,
});
const ada = createUser("ada", UserRole.Tutor);
const bob = createUser("bob", UserRole.Tutor);
const admin = createUser("admin", UserRole.Admin);
const adaScope = { actor: ada, workspace: ada };

describe("google connection", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let dataDir: string;
  let google: ReturnType<typeof createDevGoogle>;
  let now: Date;
  let syncedTutors: unknown[];

  beforeAll(async () => {
    database = await createTestDatabase();
    dataDir = await mkdtemp(join(tmpdir(), "google-"));
    await database.db
      .insert(userTable)
      .values([ada, bob, admin].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
  });

  afterAll(async () => {
    await database.drop();
    await rm(dataDir, { recursive: true });
  });

  beforeEach(async () => {
    await database.db.delete(googleConnectionTable);
    google = createDevGoogle({ dataDir, baseUrl: BASE_URL });
    now = new Date();
    syncedTutors = [];
  });

  function createUseCases(secret = "secret-of-at-least-32-characters!") {
    const logger = createLogger("silent");
    const box = createSecretBox(secret);
    const connectState = createConnectState(box, () => now);
    const outbox = createOutboxModule({ db: database.db, logger, job: { wake: () => Promise.resolve() } });
    outbox.register([
      { outbox: { "google.syncAll": { run: ({ data }) => Promise.resolve(void syncedTutors.push(data)) } } },
    ]);
    const connections = new GoogleConnectionDrizzleRepository(database.db, box);
    const transaction: GoogleTransactionType = (work) =>
      database.db.transaction((tx) =>
        work({
          connections: new GoogleConnectionDrizzleRepository(tx, box),
          events: new GoogleEventDrizzleRepository(tx),
          outbox: outbox.api.bindTo(tx),
        }),
      );
    const listCalendars = new ListCalendarsUseCase({
      connections,
      google,
      access: new GoogleAccess(connections, google),
    });
    return {
      start: new StartConnectUseCase({ google, connectState, redirectUri: REDIRECT_URI }),
      finish: new FinishConnectUseCase({ transaction, google, connectState, redirectUri: REDIRECT_URI, logger }),
      getConnection: new GetConnectionUseCase(connections),
      listCalendars,
      chooseCalendar: new ChooseCalendarUseCase({ connections, listCalendars, transaction }),
      disconnect: new DisconnectUseCase({ connections, google, logger }),
      runJobs: outbox.jobs.outbox,
    };
  }

  function answerConsent(url: string, isCalendarGranted = true) {
    const state = new URL(url).searchParams.get("state") ?? "";
    const consent = { email: EMAIL, isCalendarGranted };
    const answer = new URL(google.dev.answerConsent({ redirectUri: REDIRECT_URI, state, consent }));
    return { state, code: answer.searchParams.get("code") };
  }

  async function connect(useCases = createUseCases()) {
    const { url } = useCases.start.execute(adaScope);
    expect(await useCases.finish.execute(ada, answerConsent(url))).toBe("connected");
    return useCases;
  }

  it("connects the main calendar, starts the sync and stores no readable token", async () => {
    const { getConnection, runJobs } = await connect();

    expect(await getConnection.execute(adaScope)).toEqual({ email: EMAIL, status: "active", calendarId: "primary" });
    await runJobs();
    expect(syncedTutors).toEqual([{ tutorId: ada.userId }]);

    const [row] = await database.db.select().from(googleConnectionTable);
    expect(row?.encryptedRefreshToken).not.toContain(EMAIL);
    expect(row?.encryptedAccessToken).not.toContain(EMAIL);
    expect(row?.encryptedRefreshToken).not.toBe(row?.encryptedAccessToken);
  });

  it("does not finish connecting for another person, after ten minutes or with a changed state", async () => {
    const { start, finish } = createUseCases();
    const answer = answerConsent(start.execute(adaScope).url);

    expect(await finish.execute(bob, answer)).toBe("failed");
    expect(await finish.execute(ada, { ...answer, state: `${answer.state.slice(0, -4)}AAAA` })).toBe("failed");
    now = new Date(now.getTime() + 11 * 60_000);
    expect(await finish.execute(ada, answer)).toBe("failed");
    expect(await database.db.$count(googleConnectionTable)).toBe(0);
  });

  it("tells apart a refused consent and a calendar permission that was not given", async () => {
    const { start, finish } = createUseCases();
    const { url } = start.execute(adaScope);

    expect(await finish.execute(ada, { ...answerConsent(url), code: null })).toBe("denied");
    expect(await finish.execute(ada, answerConsent(url, false))).toBe("not-granted");
    expect(await database.db.$count(googleConnectionTable)).toBe(0);
  });

  it("does not let an admin connect their own Google account to a tutor", () => {
    const { start } = createUseCases();
    expect(() => start.execute({ actor: admin, workspace: ada })).toThrow(
      expect.objectContaining({ code: GoogleErrorCode.OnlyOwner }),
    );
  });

  it("changes the calendar only to one from the list and keeps it after reconnecting", async () => {
    const useCases = await connect();
    const { chooseCalendar, getConnection } = useCases;

    await expect(chooseCalendar.execute(adaScope, { calendarId: "foreign" })).rejects.toMatchObject({
      code: GoogleErrorCode.CalendarNotFound,
    });
    await expect(
      chooseCalendar.execute({ actor: bob, workspace: bob }, { calendarId: "lessons" }),
    ).rejects.toMatchObject({ code: GoogleErrorCode.NotConnected });

    await chooseCalendar.execute(adaScope, { calendarId: "lessons" });
    await connect(useCases);
    expect(await getConnection.execute(adaScope)).toMatchObject({ calendarId: "lessons" });
  });

  it("asks to reconnect once Google takes the access away, and works again after that", async () => {
    const useCases = await connect();
    await google.revoke(EMAIL);

    await expect(useCases.listCalendars.execute(adaScope)).rejects.toMatchObject({
      code: GoogleErrorCode.ReconnectNeeded,
    });
    expect(await useCases.getConnection.execute(adaScope)).toMatchObject({ status: "reconnect_needed" });

    await connect(useCases);
    expect(await useCases.getConnection.execute(adaScope)).toMatchObject({ status: "active" });
    expect(await useCases.listCalendars.execute(adaScope)).toHaveLength(2);
  });

  it("asks to reconnect when the tokens can no longer be decrypted", async () => {
    await connect();
    const { getConnection } = createUseCases("another-secret-of-32-characters-or-more");

    expect(await getConnection.execute(adaScope)).toMatchObject({ status: "reconnect_needed" });
  });

  it("deletes the tokens and gives the access back on disconnecting", async () => {
    const { disconnect, getConnection } = await connect();

    await disconnect.execute({ actor: bob, workspace: bob });
    expect(await getConnection.execute(adaScope)).not.toBeNull();

    await disconnect.execute(adaScope);
    expect(await getConnection.execute(adaScope)).toBeNull();
    expect((await google.dev.listAccounts()).find(({ email }) => email === EMAIL)?.hasAccess).toBe(false);
  });
});
