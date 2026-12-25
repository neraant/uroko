import { traverseContractProcedures } from "@orpc/server";
import { appContract } from "@workspace/contract/app.contract";
import { createDatabase, type DatabaseType } from "@workspace/database/client";
import { sessionTable, userTable } from "@workspace/database/schema/auth.schema";
import { parseEnv } from "@workspace/contract/shared/env.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "#src/app/app.container";
import { createLogger } from "#src/shared/log/app.logger";
import { createServices } from "#src/shared/service/service.factory";

const BASE_URL = "http://localhost:3000";
const SECRET = "test-secret-test-secret-test-secret";
const UNREACHABLE_DATABASE_URL = "postgres://postgres:postgres@127.0.0.1:1/postgres";

const PUBLIC_PROCEDURES: string[] = ["invitation.preview", "invitation.signUp"];

describe("app", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createApp>;
  let cookie: string;
  let logs = "";

  beforeAll(async () => {
    database = await createTestDatabase();
    app = createTestApp(database.db);
    cookie = await signUp();
  });

  afterAll(async () => {
    await database.drop();
  });

  function createTestApp(db: DatabaseType) {
    const logger = createLogger("info", { write: (line) => void (logs += line) });
    const env = parseEnv({ DATABASE_URL: "unused", BETTER_AUTH_SECRET: SECRET, BETTER_AUTH_URL: BASE_URL });
    return createApp({
      db,
      logger,
      services: createServices(env, logger),
      auth: {
        secret: SECRET,
        baseUrl: BASE_URL,
        trustedOrigins: [BASE_URL],
        rateLimit: false,
      },
      apiDocs: true,
    });
  }

  function authRequest(path: string, body: object): Request {
    return new Request(`${BASE_URL}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE_URL },
      body: JSON.stringify(body),
    });
  }

  async function signUp(): Promise<string> {
    const credentials = { email: "ada@example.com", password: "correct-horse-battery" };
    await app.auth.handleRequest(authRequest("/sign-up/email", { name: "Ada", ...credentials }));
    await database.db.update(userTable).set({ emailVerified: true });
    const response = await app.auth.handleRequest(authRequest("/sign-in/email", credentials));
    expect(response.status).toBe(200);
    return response.headers
      .getSetCookie()
      .map((value) => value.split(";")[0])
      .join("; ");
  }

  it("requires a session for every procedure that is not listed as public", async () => {
    const paths: string[][] = [];
    traverseContractProcedures({ router: appContract, path: [] }, ({ path }) => void paths.push([...path]));
    const open: string[] = [];

    for (const path of paths) {
      const response = await app.handleRpc(new Request(`${BASE_URL}/api/rpc/${path.join("/")}`, { method: "POST" }));
      if (response.status !== 401) {
        open.push(path.join("."));
      }
    }

    expect(paths).toContainEqual(["auth", "me"]);
    expect(open.sort()).toEqual([...PUBLIC_PROCEDURES].sort());
  });

  it("does not extend the session in process, because the new expiry cannot reach the cookie", async () => {
    const expiresAt = new Date(Date.now() + 60_000);
    await database.db.update(sessionTable).set({ expiresAt });

    await app.auth.getActor(new Headers({ cookie }), { refresh: false });

    expect(await database.db.select({ expiresAt: sessionTable.expiresAt }).from(sessionTable)).toEqual([{ expiresAt }]);
  });

  it("does not let Better Auth change the profile past its own rules", async () => {
    const request = authRequest("/update-user", { name: "", image: "https://example.com/photo.png" });
    request.headers.set("cookie", cookie);

    const response = await app.auth.handleRequest(request);

    expect(response.status).toBe(404);
  });

  it("updates the last visit at most once an hour", async () => {
    const visitAfter = async (minutes: number): Promise<{ before: Date; after: Date | null | undefined }> => {
      const before = new Date(Date.now() - minutes * 60_000);
      await database.db.update(userTable).set({ lastSeenAt: before });
      await app.auth.getActor(new Headers({ cookie }));
      const [user] = await database.db.select({ lastSeenAt: userTable.lastSeenAt }).from(userTable);
      return { before, after: user?.lastSeenAt };
    };

    const recent = await visitAfter(59);
    const old = await visitAfter(61);

    expect(recent.after).toEqual(recent.before);
    expect(old.after?.getTime()).toBeGreaterThan(Date.now() - 60_000);
  });

  it("answers a failed auth request with a bare 500 and keeps the email out of the logs", async () => {
    const unreachable = createDatabase(UNREACHABLE_DATABASE_URL);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    logs = "";

    const response = await createTestApp(unreachable.db).auth.handleRequest(
      authRequest("/sign-in/email", { email: "ada@example.com", password: "correct-horse-battery" }),
    );
    const consoleCalls = consoleError.mock.calls.map(String);
    consoleError.mockRestore();
    await unreachable.close();

    expect(consoleCalls).toEqual([]);
    expect(logs).toContain("ECONNREFUSED");
    expect(logs).not.toContain("ada@example.com");
    expect(response.status).toBe(500);
    expect(await response.text()).toBe('{"code":"INTERNAL_SERVER_ERROR","message":"Internal server error"}');
  });

  it("rejects a write from a foreign origin", async () => {
    const init = { method: "POST", headers: { cookie, origin: "https://evil.example.com" } };
    const openApi = await app.handleOpenApi(new Request(`${BASE_URL}/api/v1/anything`, init));
    const rpc = await app.handleRpc(new Request(`${BASE_URL}/api/rpc/auth/me`, init));

    expect(openApi.status).toBe(403);
    expect(rpc.status).toBe(403);
  });
});
