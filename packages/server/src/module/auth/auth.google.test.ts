import { randomUUID } from "node:crypto";
import { call } from "@orpc/server";
import { AuthErrorCode } from "@workspace/contract/auth/auth.error-code";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { InvitationErrorCode } from "@workspace/contract/invitation/invitation.error-code";
import { Locale } from "@workspace/contract/shared/locale.schema";
import { accountTable, userTable } from "@workspace/database/schema/auth.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { createLogger } from "#src/shared/log/app.logger";
import type { EmailMessageType } from "#src/shared/service/email/email.port";
import { createDevGoogle } from "#src/shared/service/google/google.dev.adapter";
import type { GoogleGrantType } from "#src/shared/service/google/google.port";

const BASE_URL = "http://localhost:3000";
const EMAIL = "ada@example.com";
const PASSWORD = "correct-horse-battery";
const FAILURE_PATH = "/sign-in?provider=google";

type AttemptType = { email?: string; callbackURL?: string; cookie?: string };

describe("signing in with Google", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let modules: ReturnType<typeof createTestApp>["modules"];
  let emails: EmailMessageType[];
  let changeGrant: (grant: GoogleGrantType) => GoogleGrantType;
  const google = createDevGoogle({ dataDir: "unused", baseUrl: BASE_URL });

  beforeAll(async () => {
    database = await createTestDatabase();
    ({ modules } = createTestApp(database.db, {
      email: { send: (message) => Promise.resolve(void emails.push(message)), mailbox: null },
      google: { ...google, exchangeCode: async (request) => changeGrant(await google.exchangeCode(request)) },
    }));
  });

  afterAll(async () => {
    await database.drop();
  });

  beforeEach(async () => {
    emails = [];
    changeGrant = (grant) => grant;
    await database.db.delete(userTable);
  });

  const send = (path: string, { body, cookie = "" }: { body?: object; cookie?: string } = {}) =>
    modules.auth.api.handleRequest(
      new Request(new URL(path, `${BASE_URL}/api/auth/`), {
        method: body ? "POST" : "GET",
        headers: { "content-type": "application/json", origin: BASE_URL, cookie },
        body: body && JSON.stringify(body),
      }),
    );

  const readCookie = (response: Response) =>
    response.headers
      .getSetCookie()
      .map((value) => value.split(";")[0])
      .join("; ");

  async function openGoogle(callbackURL = "/") {
    const response = await send("sign-in/social", {
      body: { provider: "google", callbackURL, errorCallbackURL: FAILURE_PATH },
    });
    const { url } = (await response.json()) as { url: string };
    const { searchParams } = new URL(url);
    return { state: searchParams.get("state") ?? "", searchParams, cookie: readCookie(response) };
  }

  const answer = (state: string, email: string | null) =>
    google.dev.answerConsent({
      redirectUri: `${BASE_URL}/api/auth/callback/google`,
      state,
      consent: email === null ? null : { email, isCalendarGranted: false },
    });

  const withoutDescription = (response: Response) =>
    response.headers.get("location")?.replace(/&error_description=.*$/, "");

  async function signIn({ email = EMAIL, callbackURL }: AttemptType = {}) {
    const { state, cookie } = await openGoogle(callbackURL);
    const response = await send(answer(state, email), { cookie });
    const headers = new Headers({ cookie: readCookie(response) });
    return { location: withoutDescription(response), actor: await modules.auth.api.getActor(headers) };
  }

  const signUpWithPassword = (password = PASSWORD) =>
    send("sign-up/email", { body: { name: "Someone", email: EMAIL, password } });
  const signInWithPassword = async (password = PASSWORD) =>
    (await send("sign-in/email", { body: { email: EMAIL, password } })).status;
  const readLink = () => /https?:\/\/\S+/.exec(emails.at(-1)?.text ?? "")?.[0] ?? "";
  const failedWith = (code: string) => `${FAILURE_PATH}&error=${code}`;

  async function addUser(role: ActorType["role"], email: string): Promise<ActorType> {
    const user = { name: `The ${role}`, email, role };
    const id = randomUUID();
    await database.db.insert(userTable).values({ id, ...user, emailVerified: true });
    return { userId: id, ...user };
  }

  async function invite() {
    const tutor = await addUser(UserRole.Tutor, "tutor@example.com");
    const id = randomUUID();
    await database.db.insert(studentTable).values({ id, tutorId: tutor.userId, name: "Sam", currency: "EUR" });
    const context = {
      headers: new Headers(),
      logger: createLogger("silent"),
      openScope: () => Promise.resolve({ actor: tutor, workspace: tutor }),
    };
    const { router } = modules.invitation;
    const access = await call(router.create, { id, email: null, locale: Locale.En }, { context });
    const path = access.state === "invited" ? new URL(access.url).pathname : expect.unreachable();
    return { path, revoke: () => call(router.revoke, { id }, { context }) };
  }

  it("creates a confirmed tutor, returns to the wanted page and signs in to the same account next time", async () => {
    const first = await signIn({ callbackURL: "/students?view=archive" });
    const second = await signIn();

    expect(first).toMatchObject({
      location: "/students?view=archive",
      actor: { email: EMAIL, name: "ada", role: UserRole.Tutor },
    });
    expect(second.actor?.userId).toBe(first.actor?.userId);
    expect(emails).toEqual([]);
  });

  it("asks only who the user is and saves no Google tokens", async () => {
    const { searchParams } = await openGoogle();
    expect(searchParams.get("scope")).toBe("openid email profile");
    expect(searchParams.get("redirect_uri")).toBe(`${BASE_URL}/api/auth/callback/google`);

    await signIn();
    expect(await database.db.select().from(accountTable)).toMatchObject([
      { providerId: "google", accountId: `dev-${EMAIL}`, accessToken: null, refreshToken: null, idToken: null },
    ]);
  });

  it("opens the same account by password and by Google when both confirmed the address", async () => {
    await signUpWithPassword();
    await send(readLink());

    const { actor } = await signIn({ email: "Ada@Example.com" });

    expect(actor).toMatchObject({ email: EMAIL, name: "Someone" });
    expect(await signInWithPassword()).toBe(200);
    expect(await database.db.select().from(userTable)).toHaveLength(1);
  });

  it("closes an unconfirmed password account that a stranger made with the address", async () => {
    await signUpWithPassword("password-of-a-stranger");
    const confirmLink = readLink();
    await send("request-password-reset", { body: { email: EMAIL, redirectTo: "/reset-password" } });
    const resetToken = new URL(readLink()).pathname.split("/").at(-1);

    const { actor } = await signIn();
    await send(confirmLink);
    const reset = await send("reset-password", { body: { token: resetToken, newPassword: PASSWORD } });

    expect(actor).toMatchObject({ name: "ada", role: UserRole.Tutor });
    expect(await signInWithPassword("password-of-a-stranger")).toBe(401);
    expect(reset.status).toBe(400);
    expect(await database.db.select().from(userTable)).toHaveLength(1);
  });

  it("does not trust an address that Google did not confirm", async () => {
    changeGrant = (grant) => ({ ...grant, profile: { ...grant.profile, emailVerified: false } });

    const unknown = await signIn();
    expect(unknown).toEqual({
      location: failedWith(AuthErrorCode.GoogleEmailNotVerified),
      actor: null,
    });
    expect(await database.db.select().from(userTable)).toEqual([]);

    await signUpWithPassword();
    expect((await signIn()).actor).toBeNull();
    await send(readLink());
    expect(await signIn()).toEqual({ location: failedWith("account_not_linked"), actor: null });
    expect(await signInWithPassword()).toBe(200);
  });

  it("does not let an admin in, linked or not", async () => {
    const refused = { location: failedWith(AuthErrorCode.GoogleNotForAdmin), actor: null };
    await addUser(UserRole.Admin, EMAIL);
    expect(await signIn()).toEqual(refused);
    expect(await database.db.select().from(accountTable)).toEqual([]);

    const promoted = await signIn({ email: "promoted@example.com" });
    await database.db
      .update(userTable)
      .set({ role: UserRole.Admin })
      .where(eq(userTable.id, promoted.actor?.userId ?? ""));
    expect(await signIn({ email: "promoted@example.com" })).toEqual(refused);
  });

  it("makes a student only out of someone who came from an open invitation", async () => {
    const { path, revoke } = await invite();

    expect(await signIn({ email: "sam@example.com", callbackURL: path })).toMatchObject({
      location: path,
      actor: { role: UserRole.Student },
    });

    await revoke();
    expect(await signIn({ callbackURL: path })).toEqual({
      location: failedWith(InvitationErrorCode.Closed),
      actor: null,
    });
    expect(await signIn({ callbackURL: "/invite/made-up" })).toEqual({
      location: failedWith(InvitationErrorCode.NotFound),
      actor: null,
    });
    expect((await signIn({ email: "sam@example.com", callbackURL: path })).actor).toMatchObject({ role: "student" });
  });

  it("keeps the role of a tutor who opens an invitation", async () => {
    const { path } = await invite();
    await signIn();

    expect((await signIn({ callbackURL: path })).actor).toMatchObject({ role: UserRole.Tutor });
  });

  it("goes back with an error when the user cancels or Google fails", async () => {
    const { state, cookie } = await openGoogle();
    const cancelled = await send(answer(state, null), { cookie });
    expect(cancelled.headers.get("location")).toBe(failedWith("access_denied"));

    changeGrant = () => {
      throw new Error("Google is down");
    };
    expect(await signIn()).toEqual({ location: failedWith("invalid_code"), actor: null });
  });

  it("refuses an answer that another browser started, and a used one", async () => {
    const { state, cookie } = await openGoogle();

    const stolen = await send(answer(state, EMAIL));
    expect(stolen.headers.get("location")).toContain("error=state_mismatch");
    expect((await send(answer(state, EMAIL), { cookie })).headers.get("location")).toBe("/");
    const repeated = await send(answer(state, EMAIL), { cookie });
    expect(repeated.headers.get("location")).toBe(`${BASE_URL}${failedWith("state_mismatch")}`);
  });

  it("does not link or unlink Google on request", async () => {
    const { state, cookie } = await openGoogle();
    const session = readCookie(await send(answer(state, EMAIL), { cookie }));

    for (const path of ["link-social", "unlink-account"]) {
      const response = await send(path, { body: { provider: "google", providerId: "google" }, cookie: session });
      expect(response.status).toBe(404);
    }
  });
});
