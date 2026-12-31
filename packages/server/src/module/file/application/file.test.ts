import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { FileErrorCode } from "@workspace/contract/file/file.error-code";
import type { CreateUploadInputType, UploadDtoType } from "@workspace/contract/file/file.schema";
import { MAX_FILE_SIZE } from "@workspace/contract/file/file.type";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import type { DbClientType, TransactionType } from "@workspace/database/client";
import { boardTable } from "@workspace/database/schema/board.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CompleteUploadUseCase } from "#src/module/file/application/complete-upload.use-case";
import { CreateUploadUseCase } from "#src/module/file/application/create-upload.use-case";
import {
  DELETE_OBJECTS_JOB,
  DeleteAbandonedFilesUseCase,
} from "#src/module/file/application/delete-abandoned-files.use-case";
import { GetFileUseCase } from "#src/module/file/application/get-file.use-case";
import { OpenFileUseCase } from "#src/module/file/application/open-file.use-case";
import { ReplaceFilesUseCase } from "#src/module/file/application/replace-files.use-case";
import type { FileTransactionType } from "#src/module/file/application/port/file.port";
import { createFileModule } from "#src/module/file/file.api";
import { createFileTransaction, FileDrizzleRepository } from "#src/module/file/infrastructure/file.drizzle.repository";
import type { FileTargetType } from "#src/shared/file/file.port";
import { createRecordingModule } from "#src/module/recording/recording.api";
import { createLogger } from "#src/shared/log/app.logger";
import type { NewOutboxJobType } from "#src/shared/outbox/outbox.port";
import { createDevStorage } from "#src/shared/service/storage/storage.dev.adapter";

const DAY = 24 * 60 * 60_000;

const createUser = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: userId,
  role,
});
const tutor = createUser("tutor", UserRole.Tutor);
const student = createUser("student", UserRole.Student);
const outsider = createUser("outsider", UserRole.Tutor);
const admin = createUser("admin", UserRole.Admin);

const asSelf = (actor: ActorType): ScopeType => ({ actor, workspace: actor });

describe("files", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let dataDir: string;
  let storage: ReturnType<typeof createDevStorage>;
  let files: FileDrizzleRepository;
  let createUpload: CreateUploadUseCase;
  let completeUpload: CompleteUploadUseCase;
  let openFile: OpenFileUseCase;
  let transaction: FileTransactionType;
  let jobs: NewOutboxJobType[];
  let boardVisitors: string[];

  beforeAll(async () => {
    database = await createTestDatabase();
    dataDir = await mkdtemp(join(tmpdir(), "files-"));
    await database.db
      .insert(userTable)
      .values([tutor, student, outsider, admin].map(({ userId, ...user }) => ({ id: userId, ...user })));
  });

  afterAll(async () => {
    await database.drop();
    await rm(dataDir, { recursive: true });
  });

  beforeEach(async () => {
    await database.db.delete(fileTable);
    boardVisitors = [tutor.userId, student.userId];
    jobs = [];
    const outbox = {
      add: (job: NewOutboxJobType) => Promise.resolve(void jobs.push(job)),
      rescheduleSweep: () => Promise.resolve(),
    };
    storage = createDevStorage({ dataDir, baseUrl: "http://localhost:3000", secret: "secret" });
    files = new FileDrizzleRepository(database.db);
    transaction = createFileTransaction({ db: database.db, modules, bindOutbox: () => outbox });
    createUpload = new CreateUploadUseCase(files, storage);
    completeUpload = new CompleteUploadUseCase(files, storage);
    openFile = new OpenFileUseCase(transaction, storage);
  });

  const modules = () => ({
    board: {
      fileAccess: {
        board: async ({ workspace }: ScopeType, id: string, tx: TransactionType) =>
          boardVisitors.includes(workspace.userId) && (await tx.$count(boardTable, eq(boardTable.id, id))) > 0,
      },
    },
    chat: { fileAccess: {} },
  });

  const send = ({ request: { url, method, headers } }: UploadDtoType, body: string) =>
    storage.handleDevRequest(new Request(url, { method, headers, body }));

  async function upload(scope: ScopeType, input: Partial<CreateUploadInputType> = {}): Promise<string> {
    const created = await createUpload.execute(scope, { name: "notes.txt", size: 5, ...input });
    expect((await send(created, "hello")).status).toBe(200);
    await completeUpload.execute(scope, { id: created.id });
    return created.id;
  }

  async function createBoard(client: DbClientType = database.db): Promise<FileTargetType> {
    const id = randomUUID();
    await client.insert(boardTable).values({ id, tutorId: tutor.userId, name: "Board" });
    return { type: "board", id };
  }

  const open = (scope: ScopeType, id: string) => openFile.execute(scope, { id, isDownload: false });
  const attach = (scope: ScopeType, target: FileTargetType, ...fileIds: string[]) =>
    transaction((repos) =>
      new ReplaceFilesUseCase(repos.files, repos.access).execute(scope, {
        target,
        spaceOwnerId: tutor.userId,
        fileIds,
      }),
    );
  const readRow = async (id: string) => (await database.db.select().from(fileTable).where(eq(fileTable.id, id)))[0];

  describe("upload", () => {
    it("is ready after the storage has the file, and completing it again changes nothing", async () => {
      const created = await createUpload.execute(asSelf(tutor), { name: "Урок 1.PDF", size: 5 });
      await expect(completeUpload.execute(asSelf(tutor), created)).rejects.toMatchObject({
        code: FileErrorCode.UploadFailed,
      });
      await expect(open(asSelf(tutor), created.id)).rejects.toMatchObject({ code: FileErrorCode.NotFound });

      await send(created, "hello");
      const dto = { id: created.id, name: "Урок 1.PDF", contentType: "application/pdf", size: 5 };
      expect(await completeUpload.execute(asSelf(tutor), created)).toEqual(dto);
      expect(await completeUpload.execute(asSelf(tutor), created)).toEqual(dto);
    });

    it.each([
      ["program.exe", 5, FileErrorCode.TypeNotSupported],
      ["page.html", 5, FileErrorCode.TypeNotSupported],
      ["pdf", 5, FileErrorCode.TypeNotSupported],
      ["empty.pdf", 0, FileErrorCode.Empty],
      ["film.mp4", MAX_FILE_SIZE + 1, FileErrorCode.TooLarge],
    ])("refuses %s of %i bytes before the upload", async (name, size, code) => {
      await expect(createUpload.execute(asSelf(tutor), { name, size })).rejects.toMatchObject({ code });
      expect(await database.db.$count(fileTable)).toBe(0);
    });

    it("cannot be replaced through its link after it was accepted", async () => {
      const created = await createUpload.execute(asSelf(tutor), { name: "notes.txt", size: 5 });
      await send(created, "hello");
      await completeUpload.execute(asSelf(tutor), created);

      expect((await send(created, "other")).status).toBe(412);
      expect((await send(created, "a much bigger file")).status).toBe(403);
    });

    it("refuses and deletes an object that differs from what was announced", async () => {
      const created = await createUpload.execute(asSelf(tutor), { name: "notes.txt", size: 5 });
      const key = (await readRow(created.id))?.storageKey ?? "";
      await storage.put({ key, contentType: "text/plain", body: Buffer.from("a much bigger file") });

      await expect(completeUpload.execute(asSelf(tutor), created)).rejects.toMatchObject({
        code: FileErrorCode.UploadFailed,
      });
      expect(await storage.head(key)).toBeNull();
      expect((await readRow(created.id))?.status).toBe("uploading");
    });

    it("can be completed only by the person who started it", async () => {
      const created = await createUpload.execute(asSelf(student), { name: "notes.txt", size: 5 });
      await send(created, "hello");

      for (const other of [tutor, outsider]) {
        await expect(completeUpload.execute(asSelf(other), created)).rejects.toMatchObject({
          code: FileErrorCode.NotFound,
        });
      }
    });
  });

  describe("access", () => {
    it("lets only the sender open a file that is not attached yet", async () => {
      const id = await upload(asSelf(student));

      const response = await storage.handleDevRequest(new Request(await open(asSelf(student), id)));
      expect(await response.text()).toBe("hello");
      for (const other of [tutor, outsider]) {
        await expect(open(asSelf(other), id)).rejects.toMatchObject({ code: FileErrorCode.NotFound });
      }
    });

    it("follows the object the file is attached to, for the sender too", async () => {
      const id = await upload(asSelf(student));
      await attach(asSelf(student), await createBoard(), id);

      await expect(open(asSelf(tutor), id)).resolves.toBeDefined();
      await expect(open({ actor: admin, workspace: tutor }, id)).resolves.toBeDefined();
      await expect(open(asSelf(outsider), id)).rejects.toMatchObject({ code: FileErrorCode.NotFound });

      boardVisitors = [tutor.userId];
      await expect(open(asSelf(student), id)).rejects.toMatchObject({ code: FileErrorCode.NotFound });
    });

    it("gives the name of a file only to those who can open it", async () => {
      const getFile = new GetFileUseCase(transaction);
      const id = await upload(asSelf(tutor));
      await attach(asSelf(tutor), await createBoard(), id);

      expect(await getFile.execute(asSelf(student), { id })).toMatchObject({ id, name: "notes.txt", size: 5 });
      await expect(getFile.execute(asSelf(outsider), { id })).rejects.toMatchObject({ code: FileErrorCode.NotFound });
    });

    it("does not come back to the sender when the file is detached", async () => {
      const board = await createBoard();
      const id = await upload(asSelf(student));
      await attach(asSelf(student), board, id);
      await attach(asSelf(tutor), board);

      await expect(open(asSelf(student), id)).rejects.toMatchObject({ code: FileErrorCode.NotFound });
      await expect(attach(asSelf(student), board, id)).rejects.toMatchObject({ code: FileErrorCode.NotFound });
    });

    it("gives a link that stops working after a minute", async () => {
      const url = await open(asSelf(tutor), await upload(asSelf(tutor)));
      vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 61_000 });
      try {
        expect((await storage.handleDevRequest(new Request(url))).status).toBe(403);
      } finally {
        vi.useRealTimers();
      }
    });

    it.each([
      ["photo.png", false, "inline"],
      ["photo.png", true, "attachment"],
      ["essay.docx", false, "attachment"],
    ])("opens %s (download: %s) as %s", async (name, isDownload, disposition) => {
      const id = await upload(asSelf(tutor), { name });
      const url = await openFile.execute(asSelf(tutor), { id, isDownload });
      expect(new URL(url).searchParams.get("disposition")).toBe(disposition);
    });
  });

  describe("attaching", () => {
    it("keeps exactly the given files in the given order", async () => {
      const board = await createBoard();
      const [first, second, third] = [
        await upload(asSelf(tutor)),
        await upload(asSelf(tutor)),
        await upload(asSelf(tutor)),
      ];
      const readIds = async () => (await files.listByTargets("board", [board.id])).map(({ file }) => file.id);

      await attach(asSelf(tutor), board, first, second);
      expect(await readIds()).toEqual([first, second]);
      await attach(asSelf(tutor), board, third, first, third);
      expect(await readIds()).toEqual([third, first]);
      await attach(asSelf(tutor), board);
      expect(await readIds()).toEqual([]);
    });

    it("attaches one new file to several objects created in the same transaction, and copies lists", async () => {
      const id = await upload(asSelf(tutor));
      const { api } = createFileModule({
        db: database.db,
        logger: createLogger("silent"),
        services: { storage },
        outbox: { bindTo: () => ({ add: () => Promise.resolve(), rescheduleSweep: () => Promise.resolve() }) },
        modules: () => ({ ...modules(), recording: createRecordingModule({ db: database.db }) }),
      });

      await database.db.transaction(async (tx) => {
        const attached = api.bindTo(tx);
        const [first, second] = [await createBoard(tx), await createBoard(tx)];
        const input = { spaceOwnerId: tutor.userId, fileIds: [id] };
        await attached.replaceFiles(asSelf(tutor), { ...input, target: first });
        await attached.replaceFiles(asSelf(tutor), { ...input, target: second });
        await attached.copyFiles(first, second);

        const dto = { id, name: "notes.txt", contentType: "text/plain", size: 5 };
        expect(await attached.listFiles("board", [first.id, second.id])).toEqual(
          new Map([
            [first.id, [dto]],
            [second.id, [dto]],
          ]),
        );
      });
    });

    it("moves the file into the space of the tutor who owns the target", async () => {
      const id = await upload(asSelf(student));
      expect(await readRow(id)).toMatchObject({ ownerId: student.userId, uploadedBy: student.userId });

      await attach(asSelf(student), await createBoard(), id);
      expect(await readRow(id)).toMatchObject({ ownerId: tutor.userId, uploadedBy: student.userId });
    });

    it("lets an admin attach a file in someone else's workspace", async () => {
      const adminScope = { actor: admin, workspace: tutor };
      const id = await upload(adminScope);
      await attach(adminScope, await createBoard(), id);

      await expect(open(asSelf(tutor), id)).resolves.toBeDefined();
    });

    it("refuses a file that is not uploaded or was sent by someone else", async () => {
      const board = await createBoard();
      const unfinished = await createUpload.execute(asSelf(tutor), { name: "notes.txt", size: 5 });
      const foreign = await upload(asSelf(outsider));
      const unsentByStudent = await upload(asSelf(student));

      for (const id of [unfinished.id, foreign, unsentByStudent, randomUUID()]) {
        await expect(attach(asSelf(tutor), board, id)).rejects.toMatchObject({ code: FileErrorCode.NotFound });
      }
    });

    it("lets a tutor, but not a student, attach a file for the second time", async () => {
      const id = await upload(asSelf(student));
      await attach(asSelf(student), await createBoard(), id);

      await expect(attach(asSelf(student), await createBoard(), id)).rejects.toMatchObject({
        code: FileErrorCode.NotFound,
      });
      await expect(attach(asSelf(tutor), await createBoard(), id)).resolves.toBeUndefined();

      boardVisitors = [];
      await expect(attach(asSelf(tutor), await createBoard(), id)).rejects.toMatchObject({
        code: FileErrorCode.NotFound,
      });
    });
  });

  describe("abandoned files", () => {
    let sweep: DeleteAbandonedFilesUseCase;

    beforeEach(() => {
      sweep = new DeleteAbandonedFilesUseCase(transaction);
    });

    it("are deleted a day after the upload started, attached files stay", async () => {
      const unfinished = await createUpload.execute(asSelf(tutor), { name: "notes.txt", size: 5 });
      const unsent = await upload(asSelf(tutor));
      const attached = await upload(asSelf(tutor));
      await attach(asSelf(tutor), await createBoard(), attached);

      await sweep.execute(new Date(Date.now() + DAY - 60_000));
      expect(jobs).toEqual([]);

      await sweep.execute(new Date(Date.now() + DAY + 60_000));
      const remaining = await database.db.select({ id: fileTable.id }).from(fileTable);
      expect(remaining).toEqual([{ id: attached }]);
      const storageKeys = expect.arrayContaining([`file/${unfinished.id}`, `file/${unsent}`]) as string[];
      expect(jobs).toEqual([{ kind: DELETE_OBJECTS_JOB, data: { storageKeys } }]);
    });

    it("are kept if they are being attached at the same moment", async () => {
      const board = await createBoard();
      const id = await upload(asSelf(tutor));

      await transaction(async (repos) => {
        const attaching = new ReplaceFilesUseCase(repos.files, repos.access);
        await attaching.execute(asSelf(tutor), { target: board, spaceOwnerId: tutor.userId, fileIds: [id] });
        await sweep.execute(new Date(Date.now() + 2 * DAY));
      });

      expect(await readRow(id)).toBeDefined();
      expect(jobs).toEqual([]);
    });
  });
});
