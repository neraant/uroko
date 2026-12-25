import { randomUUID } from "node:crypto";
import { implement } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { oc } from "@workspace/contract/shared/base.contract";
import { parseEnv } from "@workspace/contract/shared/env.schema";
import { type ScopeType, WORKSPACE_HEADER } from "@workspace/contract/shared/scope.schema";
import { adminLogTable } from "@workspace/database/schema/admin-log.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createApp } from "#src/app/app.container";
import { type AppRouterType, createOrpcHandlers } from "#src/app/orpc.handler";
import { createAdminModule } from "#src/module/admin/admin.api";
import { createLogger } from "#src/shared/log/app.logger";
import {
  adminMiddleware,
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";
import { createOpenScope } from "#src/shared/orpc/scope";
import { createServices } from "#src/shared/service/service.factory";

const BASE_URL = "http://localhost:3000";
const SECRET = "test-secret-test-secret-test-secret";
const LESSON_ID = "00000000-0000-4000-8000-000000000001";

const contract = {
  readLesson: oc.route({ method: "GET" }).input(z.object({ studentId: z.string().optional(), id: z.uuid() })),
  addLesson: oc.input(
    z.object({
      groupId: z.string().nullable(),
      studentId: z.string(),
      title: z.string(),
      startsAt: z.iso.datetime().transform((value) => new Date(value)),
    }),
  ),
  adminOnly: oc,
};

const os = implement(contract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);
const tutor = os.use(requireWorkspaceRole(UserRole.Tutor));

describe("scope of a request", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createApp>;
  let users: Record<"tutor" | "student" | "admin" | "secondAdmin", ActorType>;
  let handled: ScopeType[];

  beforeAll(async () => {
    database = await createTestDatabase();
    const logger = createLogger("silent");
    const env = parseEnv({ DATABASE_URL: "unused", BETTER_AUTH_SECRET: SECRET, BETTER_AUTH_URL: BASE_URL });
    app = createApp({
      db: database.db,
      logger,
      services: createServices(env, logger),
      auth: { secret: SECRET, baseUrl: BASE_URL, trustedOrigins: [BASE_URL], rateLimit: false },
      apiDocs: false,
    });
  });

  beforeEach(async () => {
    handled = [];
    const create = async (role: ActorType["role"]): Promise<ActorType> => {
      const userId = randomUUID();
      const user = { name: `The ${role}`, email: `${userId}@example.com`, role };
      await database.db.insert(userTable).values({ id: userId, ...user });
      return { userId, ...user };
    };
    users = {
      tutor: await create(UserRole.Tutor),
      student: await create(UserRole.Student),
      admin: await create(UserRole.Admin),
      secondAdmin: await create(UserRole.Admin),
    };
  });

  afterAll(async () => {
    await database.drop();
  });

  async function call(procedure: keyof typeof contract, actor: ActorType, workspaceId?: string, input?: object) {
    const remember = ({ context }: { context: { scope: ScopeType } }) => void handled.push(context.scope);
    const router = {
      readLesson: tutor.readLesson.handler(remember),
      addLesson: tutor.addLesson.handler(remember),
      adminOnly: os.adminOnly.use(adminMiddleware).handler(remember),
    };
    const { handleRpc } = createOrpcHandlers({
      router: router as unknown as AppRouterType,
      logger: createLogger("silent"),
      openScope: createOpenScope({
        getActor: () => Promise.resolve(actor),
        findWorkspace: (userId) => app.auth.findWorkspace(userId),
        logAdminCall: createAdminModule({ db: database.db }).api.logCall,
      }),
      apiDocs: false,
      trustedOrigins: [BASE_URL],
    });
    const response = await handleRpc(
      new Request(`${BASE_URL}/api/rpc/${procedure}`, {
        method: "POST",
        headers: { "content-type": "application/json", ...(workspaceId && { [WORKSPACE_HEADER]: workspaceId }) },
        body: JSON.stringify({ json: input }),
      }),
    );
    return response.status;
  }

  const readLog = (admin: ActorType) =>
    database.db.select().from(adminLogTable).where(eq(adminLogTable.adminId, admin.userId));

  it("gives a tutor and a student their own workspace, and a tutor procedure only to the tutor", async () => {
    expect(await call("readLesson", users.tutor, undefined, { id: LESSON_ID })).toBe(200);
    expect(await call("readLesson", users.student, undefined, { id: LESSON_ID })).toBe(403);

    const { userId, name, role } = users.tutor;
    expect(handled).toEqual([{ actor: users.tutor, workspace: { userId, name, role } }]);
  });

  it("rejects the workspace header of anyone but an admin, their own ID included", async () => {
    expect(await call("readLesson", users.tutor, users.student.userId, { id: LESSON_ID })).toBe(403);
    expect(await call("readLesson", users.tutor, users.tutor.userId, { id: LESSON_ID })).toBe(403);
    expect(await call("readLesson", users.student, users.tutor.userId, { id: LESSON_ID })).toBe(403);
    expect(handled).toEqual([]);
  });

  it("lets an admin act in the workspace of a tutor and logs what was read and changed", async () => {
    const { tutor: owner, admin } = users;

    expect(await call("readLesson", admin, owner.userId, { studentId: "student-1", id: LESSON_ID })).toBe(200);
    const lesson = { groupId: null, studentId: "student-1", title: "Secret", startsAt: "2026-01-01T00:00:00Z" };
    expect(await call("addLesson", admin, owner.userId, lesson)).toBe(200);

    expect(handled.map(({ actor, workspace }) => [actor.userId, workspace.userId])).toEqual([
      [admin.userId, owner.userId],
      [admin.userId, owner.userId],
    ]);
    const who = {
      adminId: admin.userId,
      adminName: admin.name,
      workspaceId: owner.userId,
      workspaceName: owner.name,
    };
    const log = await readLog(admin);
    expect(log).toHaveLength(2);
    expect(log).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ ...who, procedure: "readLesson", access: "read", targetId: LESSON_ID }),
        expect.objectContaining({ ...who, procedure: "addLesson", access: "change", targetId: "student-1" }),
      ]),
    );
  });

  it("gives an admin without a workspace admin procedures only and logs nothing", async () => {
    expect(await call("readLesson", users.admin, undefined, { id: LESSON_ID })).toBe(403);
    expect(await call("adminOnly", users.admin)).toBe(200);
    expect(await call("adminOnly", users.tutor)).toBe(403);
    expect(await readLog(users.admin)).toEqual([]);
  });

  it("answers the same for a missing workspace and for the workspace of an admin", async () => {
    expect(await call("adminOnly", users.admin, "missing")).toBe(404);
    expect(await call("adminOnly", users.admin, users.secondAdmin.userId)).toBe(404);
    expect(await call("adminOnly", users.admin, users.admin.userId)).toBe(404);
  });

  it("keeps the log when both users are deleted, and refuses to change it", async () => {
    const { tutor: owner, admin } = users;
    await call("readLesson", admin, owner.userId, { id: LESSON_ID });

    for (const { userId } of [owner, admin]) {
      await database.db.delete(userTable).where(eq(userTable.id, userId));
    }

    const log = await readLog(admin);
    expect(log).toMatchObject([{ adminName: admin.name, workspaceName: owner.name }]);
    const refused = { cause: { message: "admin_log is append-only" } };
    await expect(database.db.update(adminLogTable).set({ adminName: "Nobody" })).rejects.toMatchObject(refused);
    await expect(database.db.delete(adminLogTable)).rejects.toMatchObject(refused);
    await expect(database.db.execute(sql`TRUNCATE ${adminLogTable}`)).rejects.toMatchObject(refused);
    expect(await readLog(admin)).toEqual(log);
  });
});
