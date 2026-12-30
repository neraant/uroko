import { rateLimitTable, sessionTable, userTable } from "@workspace/database/schema/auth.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createAuthModule } from "#src/module/auth/auth.api";
import { toAccessChannel } from "#src/shared/realtime/channel.access";
import { createLogger } from "#src/shared/log/app.logger";
import type { EmailMessageType } from "#src/shared/service/email/email.port";
import { createDevGoogle } from "#src/shared/service/google/google.dev.adapter";

const BASE_URL = "http://localhost:3000";
const EMAIL = "ada@example.com";
const PASSWORD = "correct-horse-battery";
const NEW_PASSWORD = "another-horse-battery";
const MINUTE_MS = 60_000;

describe("password accounts", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let auth: ReturnType<typeof createAuthModule>["api"];
  let emails: EmailMessageType[];
  let announcements: string[];
  let isEmailDown = false;
  let logs: string;
  let requestCount = 0;

  beforeAll(async () => {
    database = await createTestDatabase();
    auth = createAuthModule({
      db: database.db,
      logger: createLogger("info", { write: (line) => void (logs += line) }),
      services: {
        email: {
          send: (message) =>
            isEmailDown ? Promise.reject(new Error("down")) : Promise.resolve(void emails.push(message)),
        },
        realtime: { publish: (channel) => Promise.resolve(void announcements.push(channel)) },
        google: createDevGoogle({ dataDir: "unused", baseUrl: BASE_URL }),
      },
      config: {
        secret: "test-secret-test-secret-test-secret",
        baseUrl: BASE_URL,
        trustedOrigins: [BASE_URL],
        rateLimit: true,
      },
      modules: () => ({ invitation: { api: { getInvitedRole: () => Promise.resolve(null) } } }),
    }).api;
  });

  beforeEach(async () => {
    emails = [];
    announcements = [];
    isEmailDown = false;
    logs = "";
    await database.db.delete(userTable);
    await database.db.delete(rateLimitTable);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await database.drop();
  });

  function createUniqueIp(): string {
    requestCount += 1;
    return `10.0.${Math.floor(requestCount / 250)}.${(requestCount % 250) + 1}`;
  }

  function send(path: string, body?: object, headers: Record<string, string> = {}): Promise<Response> {
    return auth.handleRequest(
      new Request(new URL(path, `${BASE_URL}/api/auth/`), {
        method: body ? "POST" : "GET",
        headers: {
          "content-type": "application/json",
          origin: BASE_URL,
          "x-forwarded-for": createUniqueIp(),
          ...headers,
        },
        body: body && JSON.stringify(body),
      }),
    );
  }

  const signUp = (body: object = {}, headers?: Record<string, string>) =>
    send("sign-up/email", { name: "Ada", email: EMAIL, password: PASSWORD, ...body }, headers);
  const signIn = (password: string, { email = EMAIL, cookie = "" } = {}) =>
    send("sign-in/email", { email, password }, { cookie });
  const askForReset = () => send("request-password-reset", { email: EMAIL, redirectTo: "/reset-password" });

  const lastLink = () => /https?:\/\/\S+/.exec(emails.at(-1)?.text ?? "")?.[0] ?? "";
  const lastResetToken = () => new URL(lastLink()).pathname.split("/").at(-1);
  const readCookie = (response: Response) =>
    response.headers
      .getSetCookie()
      .map((value) => value.split(";")[0])
      .join("; ");
  const hasSession = async (cookie: string) => (await auth.getActor(new Headers({ cookie }))) !== null;

  async function createAccount(): Promise<void> {
    await signUp();
    await send(lastLink());
  }

  it("lets a tutor in only after the address is confirmed", async () => {
    await signUp({ callbackURL: "/sign-in?confirmed=1&next=%2Fstudents" }, { "accept-language": "ru" });
    expect(emails).toMatchObject([{ to: { email: EMAIL }, subject: "Подтвердите почту" }]);

    const early = await signIn(PASSWORD);
    expect(early.status).toBe(403);
    expect(await early.json()).toMatchObject({ code: "EMAIL_NOT_VERIFIED" });

    const confirmed = await send(new URL(lastLink()).href);
    expect(confirmed.status).toBe(302);

    const signedIn = await signIn(PASSWORD);
    expect(signedIn.status).toBe(200);
    expect(await auth.getActor(new Headers({ cookie: readCookie(signedIn) }))).toMatchObject({ role: "tutor" });
  });

  it("returns to the address given at sign-up, and reports an expired link there", async () => {
    await signUp({ callbackURL: "/sign-in?confirmed=1&next=%2Fstudents" });
    const link = lastLink();

    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 25 * 60 * MINUTE_MS });
    const expired = await send(link);
    vi.useRealTimers();
    const opened = await send(link);

    expect(expired.headers.get("location")).toBe("/sign-in?confirmed=1&next=%2Fstudents&error=TOKEN_EXPIRED");
    expect(opened.headers.get("location")).toBe("/sign-in?confirmed=1&next=%2Fstudents");
  });

  it("answers the same for a registered and a missing address", async () => {
    await createAccount();
    const read = async (response: Response) => ({ status: response.status, body: (await response.json()) as object });

    const wrongPassword = await read(await signIn("wrong-password"));
    const missingAccount = await read(await signIn("wrong-password", { email: "nobody@example.com" }));
    expect(wrongPassword).toEqual(missingAccount);

    const knownReset = await read(await askForReset());
    const missingReset = await read(await send("request-password-reset", { email: "nobody@example.com" }));
    expect(knownReset).toEqual(missingReset);

    const repeated = await read(await signUp());
    const fresh = await read(await signUp({ email: "grace@example.com" }));
    expect(repeated.status).toBe(fresh.status);
    expect(Object.keys(repeated.body)).toEqual(Object.keys(fresh.body));
    expect(repeated.body).toMatchObject({ token: null, user: { emailVerified: false, role: "tutor" } });
    expect(logs).not.toContain("example.com");
  });

  it("tells the owner about a repeated sign-up and leaves the password as it was", async () => {
    await createAccount();

    await signUp({ password: NEW_PASSWORD });

    expect(emails.at(-1)).toMatchObject({ to: { email: EMAIL }, subject: "You already have an account" });
    expect((await signIn(NEW_PASSWORD)).status).toBe(401);
    expect((await signIn(PASSWORD)).status).toBe(200);
  });

  it("gives the address to its owner when someone else signed up with it first", async () => {
    await signUp({ password: "password-of-a-stranger" });
    await signUp({ password: PASSWORD });

    const reset = await send("reset-password", { token: lastResetToken(), newPassword: PASSWORD });

    expect(reset.status).toBe(200);
    expect((await signIn("password-of-a-stranger")).status).toBe(401);
    expect((await signIn(PASSWORD)).status).toBe(200);
  });

  it("resets the password once, ends all sessions and cancels the older links", async () => {
    await createAccount();
    const session = readCookie(await signIn(PASSWORD));
    await askForReset();
    const olderToken = lastResetToken();
    await askForReset();
    const token = lastResetToken();

    expect((await send("reset-password", { token, newPassword: NEW_PASSWORD })).status).toBe(200);

    expect(await hasSession(session)).toBe(false);
    expect(announcements).toHaveLength(1);
    expect((await signIn(PASSWORD)).status).toBe(401);
    expect((await signIn(NEW_PASSWORD)).status).toBe(200);
    for (const used of [token, olderToken]) {
      const response = await send("reset-password", { token: used, newPassword: PASSWORD });
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ code: "INVALID_TOKEN" });
    }
  });

  it("keeps the reset link valid for 1 hour", async () => {
    await createAccount();
    await askForReset();
    const link = lastLink();
    const start = Date.now();

    vi.useFakeTimers({ toFake: ["Date"], now: start + 59 * MINUTE_MS });
    expect((await send(link)).headers.get("location")).toContain("/reset-password?token=");
    vi.setSystemTime(start + 61 * MINUTE_MS);
    expect((await send(link)).headers.get("location")).toContain("/reset-password?error=INVALID_TOKEN");
    expect((await send("reset-password", { token: lastResetToken(), newPassword: NEW_PASSWORD })).status).toBe(400);
  });

  it("signs out on this device or on all devices", async () => {
    await createAccount();
    const [first, second, third] = [
      readCookie(await signIn(PASSWORD)),
      readCookie(await signIn(PASSWORD)),
      readCookie(await signIn(PASSWORD)),
    ];

    const [user] = await database.db.select().from(userTable);
    const channel = toAccessChannel(user?.id ?? "");

    await send("sign-out", {}, { cookie: first });
    expect(announcements).toEqual([channel]);
    expect(await hasSession(first)).toBe(false);
    expect(await hasSession(second)).toBe(true);

    await send("revoke-sessions", {}, { cookie: second });
    expect(await hasSession(third)).toBe(false);
    expect(await database.db.select().from(sessionTable)).toEqual([]);
    expect(announcements).toEqual([channel, channel]);
  });

  describe("limit of sign-in attempts per account", () => {
    const useUpAttempts = async (email: string) =>
      Promise.all(Array.from({ length: 12 }, async () => (await signIn("wrong-password", { email })).status));

    it("lets 10 parallel attempts through, for a registered and a missing address alike", async () => {
      await createAccount();

      for (const email of [EMAIL, "missing@example.com"]) {
        const statuses = await useUpAttempts(email);
        expect(statuses.filter((status) => status === 401)).toHaveLength(10);
        const refused = await signIn(PASSWORD, { email: email.toUpperCase() });
        expect(refused.status).toBe(429);
        expect(Number(refused.headers.get("x-retry-after"))).toBeGreaterThan(14 * 60);
      }

      vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 15 * MINUTE_MS });
      expect((await signIn(PASSWORD)).status).toBe(200);
    });

    it("does not lock the owner out of a browser that was signed in before", async () => {
      const email = "owner@example.com";
      await signUp({ email });
      await send(lastLink());
      const cookie = readCookie(await signIn(PASSWORD, { email }));
      await useUpAttempts(email);

      expect((await signIn(PASSWORD, { email })).status).toBe(429);
      expect((await signIn(PASSWORD, { email, cookie })).status).toBe(200);
      expect((await signIn(PASSWORD, { email, cookie: cookie.replace("device=", "device=x") })).status).toBe(429);
    });

    it("lets the owner in after a password reset", async () => {
      const email = "locked@example.com";
      await signUp({ email });
      await send(lastLink());
      await useUpAttempts(email);

      await send("request-password-reset", { email, redirectTo: "/reset-password" });
      const reset = await send("reset-password", { token: lastResetToken(), newPassword: NEW_PASSWORD });

      expect((await signIn(NEW_PASSWORD, { email, cookie: readCookie(reset) })).status).toBe(200);
    });
  });

  it("sends at most 5 emails of one kind per hour to one address", async () => {
    const email = "flooded@example.com";
    for (let attempt = 0; attempt < 7; attempt += 1) {
      await signUp({ email });
    }

    expect(emails.map(({ subject }) => subject)).toEqual([
      "Confirm your email",
      ...Array.from({ length: 5 }, () => "You already have an account"),
    ]);
  });

  it("sends the reset link to the reset form whatever the request says", async () => {
    await createAccount();
    for (const redirectTo of [undefined, "/dashboard", "/reset-password?next=%2Fstudents"]) {
      await send("request-password-reset", { email: EMAIL, redirectTo });
    }

    const locations = await Promise.all(
      emails
        .slice(1)
        .map(async ({ text }) => (await send(/https?:\/\/\S+/.exec(text)?.[0] ?? "")).headers.get("location")),
    );
    expect(locations).toEqual([
      expect.stringContaining("/reset-password?token="),
      expect.stringContaining("/reset-password?token="),
      expect.stringContaining("/reset-password?next=%2Fstudents&token="),
    ]);
  });

  it("does not count an email that failed or was used against the limit", async () => {
    await createAccount();
    isEmailDown = true;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      await askForReset();
    }
    isEmailDown = false;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await askForReset();
    }
    expect(emails).toHaveLength(1 + 5);

    await send("reset-password", { token: lastResetToken(), newPassword: NEW_PASSWORD });
    await askForReset();
    expect(emails).toHaveLength(1 + 5 + 1);
  });

  it("creates a student only through the server, and leads them back to the invitation", async () => {
    const input = { name: "Mia", email: "mia@example.com", password: PASSWORD, returnPath: "/invite/abc" };
    await auth.signUpStudent(input, crypto.randomUUID(), new Headers({ cookie: "uroko_locale=ru" }));

    expect(emails).toMatchObject([{ subject: "Подтвердите почту" }]);
    expect((await send(lastLink())).headers.get("location")).toBe("/sign-in?confirmed=1&next=%2Finvite%2Fabc");
    const readRole = async (email: string) =>
      (await database.db.select({ role: userTable.role }).from(userTable).where(eq(userTable.email, email)))[0]?.role;
    expect(await readRole("mia@example.com")).toBe("student");

    await auth.signUpStudent(input, crypto.randomUUID(), new Headers());
    expect(emails.at(-1)?.subject).toBe("You already have an account");
    expect((await send(lastLink())).headers.get("location")).toContain("/reset-password?next=%2Finvite%2Fabc");

    await signUp({ email: "eve@example.com", role: "student" });
    expect(await readRole("eve@example.com")).not.toBe("student");
  });
});
