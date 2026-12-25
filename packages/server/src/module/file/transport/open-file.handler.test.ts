import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { profileTable } from "@workspace/database/schema/profile.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { createFileModule } from "#src/module/file/file.api";
import { createLogger } from "#src/shared/log/app.logger";
import { createOpenScope } from "#src/shared/orpc/scope";
import { createDevStorage } from "#src/shared/service/storage/storage.dev.adapter";

const tutor: ActorType = { userId: "tutor", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const admin: ActorType = { userId: "admin", email: "admin@example.com", name: "Admin", role: UserRole.Admin };

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let dataDir: string;
let file: ReturnType<typeof createFileModule>;
let attachedId: string;
const logAdminCall = vi.fn(() => Promise.resolve());

beforeAll(async () => {
  database = await createTestDatabase();
  dataDir = await mkdtemp(join(tmpdir(), "file-handler-"));
  await database.db.insert(userTable).values([tutor, admin].map(({ userId, ...user }) => ({ id: userId, ...user })));
  await database.db.insert(profileTable).values({ userId: tutor.userId, locale: "en" });

  attachedId = randomUUID();
  await database.db.insert(fileTable).values({
    id: attachedId,
    ownerId: tutor.userId,
    uploadedBy: tutor.userId,
    storageKey: `file/${attachedId}`,
    name: "photo.png",
    contentType: "image/png",
    size: 5,
    status: "ready",
  });
  file = createFileModule({
    db: database.db,
    logger: createLogger("silent"),
    services: { storage: createDevStorage({ dataDir, baseUrl: "http://localhost:3000", secret: "secret" }) },
    outbox: { bindTo: () => ({ add: () => Promise.resolve(), rescheduleSweep: () => Promise.resolve() }) },
    modules: () => ({
      profile: { fileAccess: { profile: ({ workspace }, id) => Promise.resolve(workspace.userId === id) } },
      recording: { fileAccess: {}, api: { getUsedBytes: () => Promise.resolve(0) } },
    }),
  });
  await database.db.transaction((tx) =>
    file.api
      .bindTo(tx)
      .replaceFiles(
        { actor: tutor, workspace: tutor },
        { target: { type: "profile", id: tutor.userId }, spaceOwnerId: tutor.userId, fileIds: [attachedId] },
      ),
  );
});

beforeEach(() => {
  logAdminCall.mockClear();
});

afterAll(async () => {
  await database.drop();
  await rm(dataDir, { recursive: true });
});

function open(actor: ActorType | null, { id = attachedId, query = "" } = {}): Promise<Response> {
  const openScope = createOpenScope({
    getActor: () => Promise.resolve(actor),
    findWorkspace: (userId) => Promise.resolve(userId === tutor.userId ? tutor : null),
    logAdminCall,
  });
  return file.api.handleOpen({ request: new Request(`http://localhost:3000/api/files/${id}${query}`), id, openScope });
}

it("redirects to a storage link that no cache may keep", async () => {
  const response = await open(tutor);
  expect(response.status).toBe(302);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("location")).toContain("disposition=inline");
  expect((await open(tutor, { query: "?download" })).headers.get("location")).toContain("disposition=attachment");
});

it("answers with an error and no link to those who may not open the file", async () => {
  const answers = await Promise.all([
    open(null),
    open(admin),
    open(tutor, { id: randomUUID() }),
    open(tutor, { id: "not-an-id" }),
    open(tutor, { query: "?workspace=tutor" }),
  ]);

  expect(answers.map(({ status }) => status)).toEqual([401, 404, 404, 404, 403]);
  expect(answers.every(({ headers }) => !headers.has("location"))).toBe(true);
  expect(logAdminCall).not.toHaveBeenCalled();
});

it("opens a file for an admin in the workspace from the address and logs it", async () => {
  expect((await open(admin, { query: "?workspace=tutor" })).status).toBe(302);
  expect(logAdminCall).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ actor: admin, workspace: tutor }), {
    procedure: "file.open",
    access: "read",
    targetId: attachedId,
  });
});
