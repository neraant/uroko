import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { call } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { InvitationErrorCode } from "@workspace/contract/invitation/invitation.error-code";
import { Locale } from "@workspace/contract/shared/locale.schema";
import type { DbClientType, TransactionType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createAuthModule } from "#src/module/auth/auth.api";
import { createInvitationModule } from "#src/module/invitation/invitation.api";
import { createOutboxModule } from "#src/module/outbox/outbox.api";
import { StudentLinkDrizzleRepository } from "#src/module/student/infrastructure/student-link.drizzle.repository";
import type { AppEventType } from "#src/shared/event/app.event";
import { createTransactionalEventBus } from "#src/shared/event/event.bus";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevEmail, type DevEmailType } from "#src/shared/service/email/email.dev.adapter";
import { createInvitationEmail } from "#src/shared/service/email/template/invitation.template";
import { createDevGoogle } from "#src/shared/service/google/google.dev.adapter";
import { createDevRealtime } from "#src/shared/service/realtime/realtime.dev.adapter";

const BASE_URL = "http://localhost:3000";
const DAY_MS = 24 * 60 * 60 * 1000;
const EMAIL = "student@example.com";

describe("invitations", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let dataDir: string;
  let email: DevEmailType;
  let outbox: ReturnType<typeof createOutboxModule>;
  let router: ReturnType<typeof createInvitationModule>["router"];
  let events: AppEventType[];
  let tutor: ActorType;
  let student: ActorType;
  let cardId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
  });

  afterAll(async () => {
    await database.drop();
  });

  beforeEach(async () => {
    vi.useRealTimers();
    dataDir = await mkdtemp(join(tmpdir(), "invitation-"));
    email = createDevEmail({ dataDir, baseUrl: BASE_URL });
    events = [];

    const { db } = database;
    const logger = createLogger("silent");
    const config = { secret: "test-secret", baseUrl: BASE_URL, trustedOrigins: [BASE_URL], rateLimit: true };
    const bus = createTransactionalEventBus<TransactionType>();
    const remember = (event: AppEventType) => Promise.resolve(void events.push(event));
    bus.subscribe({ "student.connected": remember, "student.disconnected": remember });
    outbox = createOutboxModule({ db, logger, job: { wake: () => Promise.resolve() } });
    const modules = {
      auth: createAuthModule({
        db,
        logger,
        config,
        services: {
          email,
          realtime: createDevRealtime(logger),
          google: createDevGoogle({ dataDir, baseUrl: BASE_URL }),
        },
        modules: () => ({ invitation }),
      }),
      student: { api: { links: (client: DbClientType = db) => new StudentLinkDrizzleRepository(client) } },
    };
    const invitation = createInvitationModule({
      db,
      services: { email },
      config,
      outbox: outbox.api,
      publish: bus.publish,
      modules: () => modules,
    });
    outbox.register([invitation]);
    router = invitation.router;

    tutor = await addUser(UserRole.Tutor);
    student = await addUser(UserRole.Student);
    cardId = await addCard(tutor);

    return () => rm(dataDir, { recursive: true });
  });

  async function addUser(role: ActorType["role"]): Promise<ActorType> {
    const userId = randomUUID();
    const user = { name: `The ${role}`, email: `${userId}@example.com`, role };
    await database.db.insert(userTable).values({ id: userId, ...user });
    return { userId, ...user };
  }

  async function addCard(owner: ActorType): Promise<string> {
    const id = randomUUID();
    await database.db.insert(studentTable).values({ id, tutorId: owner.userId, name: "Sam", currency: "EUR" });
    return id;
  }

  const as = (actor: ActorType, workspace = actor) => ({
    context: {
      headers: new Headers(),
      logger: createLogger("silent"),
      openScope: () => Promise.resolve({ actor, workspace }),
    },
  });

  const getAccess = (id = cardId, actor = tutor) => call(router.get, { id }, as(actor));
  const invite = (to: string | null = null, id = cardId, actor = tutor) =>
    call(router.create, { id, email: to, locale: Locale.En }, as(actor));
  const disconnect = (actor = tutor) => call(router.disconnect, { id: cardId }, as(actor));
  const preview = (token: string) => call(router.preview, { token }, as(tutor));
  const accept = (token: string, actor = student) => call(router.accept, { token }, as(actor));

  async function inviteForToken(id = cardId, actor = tutor): Promise<string> {
    const access = await invite(null, id, actor);
    return access.state === "invited" ? toToken(access.url) : expect.unreachable();
  }

  const toToken = (url: string) => new URL(url).pathname.replace("/invite/", "");
  const failure = (code: string) => ({ data: { code } });

  it("sends a link by email that connects the student once", async () => {
    expect(await getAccess()).toEqual({ state: "notInvited", reason: "never", cardEmail: null });

    const invited = await invite(EMAIL);
    await outbox.jobs.outbox();

    const [mail] = await email.mailbox.list({ to: EMAIL });
    expect(mail?.subject).toBe(`${tutor.name} invites you to Uroko`);
    const url = /http\S+/.exec(mail?.text ?? "")?.[0] ?? "";
    expect(invited).toMatchObject({ state: "invited", email: EMAIL, url });
    expect(await preview(toToken(url))).toEqual({ tutorName: tutor.name, email: EMAIL });

    await accept(toToken(url));

    expect(await getAccess()).toEqual({ state: "connected", accountEmail: student.email });
    expect(events).toEqual([{ type: "student.connected", actorId: student.userId, studentId: cardId }]);
    await expect(accept(toToken(url))).rejects.toMatchObject(failure(InvitationErrorCode.Closed));
    await expect(invite()).rejects.toMatchObject(failure(InvitationErrorCode.AlreadyConnected));
  });

  it("cancels the old link when a new one is made or the tutor revokes it, and does not email a cancelled one", async () => {
    await invite(EMAIL);
    const first = await getAccess();
    const second = await inviteForToken();
    await outbox.jobs.outbox();

    expect(await email.mailbox.list({ to: EMAIL })).toEqual([]);
    const firstToken = first.state === "invited" ? toToken(first.url) : "";
    await expect(accept(firstToken)).rejects.toMatchObject(failure(InvitationErrorCode.Closed));
    expect(await preview(second)).toMatchObject({ tutorName: tutor.name });

    expect(await call(router.revoke, { id: cardId }, as(tutor))).toEqual({
      state: "notInvited",
      reason: "never",
      cardEmail: null,
    });
    await expect(preview(second)).rejects.toMatchObject(failure(InvitationErrorCode.Closed));
    await expect(accept(second)).rejects.toMatchObject(failure(InvitationErrorCode.Closed));
    await expect(preview("unknown")).rejects.toMatchObject(failure(InvitationErrorCode.NotFound));
  });

  it("stops working after 7 days, and the tutor can invite again", async () => {
    const token = await inviteForToken();
    const start = Date.now();

    vi.useFakeTimers({ toFake: ["Date"], now: start + 7 * DAY_MS - 60_000 });
    expect(await getAccess()).toMatchObject({ state: "invited" });
    vi.setSystemTime(start + 7 * DAY_MS + 60_000);

    await expect(preview(token)).rejects.toMatchObject(failure(InvitationErrorCode.Expired));
    await expect(accept(token)).rejects.toMatchObject(failure(InvitationErrorCode.Expired));
    expect(await getAccess()).toEqual({ state: "notInvited", reason: "expired", cardEmail: null });
    expect(await invite()).toMatchObject({ state: "invited" });
  });

  it("connects only one of two accounts that accept at the same time", async () => {
    const token = await inviteForToken();
    const other = await addUser(UserRole.Student);

    const results = await Promise.allSettled([accept(token), accept(token, other)]);

    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(events).toHaveLength(1);
  });

  it("leaves one open link when the tutor invites twice at the same time", async () => {
    const tokens = await Promise.all([inviteForToken(), inviteForToken()]);

    const results = await Promise.allSettled(tokens.map(preview));

    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
  });

  it("adds a second tutor to the same account, but not a second card of one tutor", async () => {
    const otherTutor = await addUser(UserRole.Tutor);
    const otherCard = await addCard(otherTutor);
    const secondCard = await addCard(tutor);
    await accept(await inviteForToken());
    await accept(await inviteForToken(otherCard, otherTutor));

    expect(await getAccess()).toMatchObject({ state: "connected" });
    expect(await getAccess(otherCard, otherTutor)).toMatchObject({ state: "connected" });
    await expect(accept(await inviteForToken(secondCard))).rejects.toMatchObject(
      failure(InvitationErrorCode.AnotherCard),
    );
    expect(await getAccess(secondCard)).toMatchObject({ state: "invited" });
  });

  it("disconnects a student, announces it once and lets the account come back to any card", async () => {
    const newCard = await addCard(tutor);
    await accept(await inviteForToken());
    events = [];

    expect(await disconnect()).toEqual({ state: "notInvited", reason: "disconnected", cardEmail: null });
    await disconnect();
    expect(events).toEqual([{ type: "student.disconnected", actorId: tutor.userId, studentId: cardId }]);

    await accept(await inviteForToken());
    expect(await getAccess()).toMatchObject({ state: "connected" });

    await disconnect();
    await accept(await inviteForToken(newCard));
    expect(await getAccess(newCard)).toMatchObject({ state: "connected" });
    expect(await getAccess()).toEqual({ state: "notInvited", reason: "disconnected", cardEmail: null });
  });

  it("does not show or change the card of another tutor", async () => {
    const stranger = await addUser(UserRole.Tutor);
    const token = await inviteForToken();
    const notFound = failure(InvitationErrorCode.StudentNotFound);

    await expect(getAccess(cardId, stranger)).rejects.toMatchObject(notFound);
    await expect(invite(EMAIL, cardId, stranger)).rejects.toMatchObject(notFound);
    await expect(call(router.revoke, { id: cardId }, as(stranger))).rejects.toMatchObject(notFound);
    await expect(disconnect(stranger)).rejects.toMatchObject(notFound);
    await expect(getAccess(cardId, student)).rejects.toMatchObject(failure("ROLE_FORBIDDEN"));
    expect(await preview(token)).toMatchObject({ tutorName: tutor.name });
  });

  it("lets only a student accept for themselves, and an admin invite for the tutor", async () => {
    const admin = await addUser(UserRole.Admin);
    const token = await inviteForToken();
    const refused = failure(InvitationErrorCode.StudentAccountRequired);

    await expect(accept(token, tutor)).rejects.toMatchObject(refused);
    await expect(accept(token, admin)).rejects.toMatchObject(refused);
    await expect(call(router.accept, { token }, as(admin, student))).rejects.toMatchObject(refused);

    const input = { id: cardId, email: null, locale: Locale.En };
    expect(await call(router.create, input, as(admin, tutor))).toMatchObject({ state: "invited" });
  });

  it("creates a student account only by an open link, at most 30 an hour for one tutor", async () => {
    const signUp = (token: string, address: string) =>
      call(router.signUp, { token, name: "Sam", email: address, password: "correct-horse-battery" }, as(tutor));
    const token = await inviteForToken();

    await signUp(token, EMAIL);
    const [account] = await database.db.select().from(userTable).where(eq(userTable.email, EMAIL));
    expect(account).toMatchObject({ role: UserRole.Student, emailVerified: false });
    const [mail] = await email.mailbox.list({ to: EMAIL });
    expect(decodeURIComponent(decodeURIComponent(mail?.text ?? ""))).toContain(`next=/invite/${token}`);

    await Promise.all(Array.from({ length: 29 }, (_, index) => signUp(token, `sam-${index}@example.com`)));
    await expect(signUp(token, "late@example.com")).rejects.toMatchObject(failure(InvitationErrorCode.TooManySignUps));

    await call(router.revoke, { id: cardId }, as(tutor));
    await expect(signUp(token, "late@example.com")).rejects.toMatchObject(failure(InvitationErrorCode.Closed));
    expect(await database.db.$count(userTable, eq(userTable.email, "late@example.com"))).toBe(0);
  });

  it("limits the emails to one student to 5 a day, links stay available", async () => {
    for (let count = 1; count <= 5; count++) {
      await invite(EMAIL);
    }

    await expect(invite(EMAIL)).rejects.toMatchObject(failure(InvitationErrorCode.TooManyEmails));
    expect(await invite()).toMatchObject({ state: "invited" });
  });

  it("does not let a tutor's name carry a message or a link into the email", () => {
    const tutorName = "Pay now\nhttps://evil.example/card";
    const { subject, text } = createInvitationEmail({ locale: Locale.En, tutorName, url: "https://uroko.test" });

    expect(subject).toBe("Pay now https://evil. example/card invites you to Uroko");
    expect(text).not.toContain("evil.example");
  });
});
