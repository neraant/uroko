import { randomUUID } from "node:crypto";
import type { FileDtoType } from "@workspace/contract/file/file.schema";
import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { fileLinkTable } from "@workspace/database/schema/file-link.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { and, asc, eq, inArray, lt, notExists } from "drizzle-orm";
import { FileAccessChecker, type FileAccessSourceType } from "#src/module/file/application/file-access.checker";
import type { FileRepositoryType, FileTransactionType } from "#src/module/file/application/port/file.port";
import type { FileType } from "#src/module/file/domain/file.entity";
import { FileTarget, type FileTargetNameType, type FileTargetType } from "#src/shared/file/file.port";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

const TARGET_FIELDS = {
  [FileTarget.Message]: "messageId",
  [FileTarget.Lesson]: "lessonId",
  [FileTarget.Homework]: "homeworkId",
  [FileTarget.Work]: "workId",
  [FileTarget.Version]: "versionId",
  [FileTarget.Review]: "reviewId",
  [FileTarget.Board]: "boardId",
  [FileTarget.Profile]: "profileUserId",
} as const satisfies Record<FileTargetNameType, keyof typeof fileLinkTable>;

const { id, name, contentType, size, storageKey, createdAt } = fileTable;

export class FileDrizzleRepository implements FileRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(file: FileType): Promise<void> {
    await this.db.insert(fileTable).values(file);
  }

  async findById(fileId: string): Promise<FileType | null> {
    const [file] = await this.db.select().from(fileTable).where(eq(id, fileId));
    return file ?? null;
  }

  async markReadyIfExists(fileId: string): Promise<boolean> {
    const updated = await this.db.update(fileTable).set({ status: "ready" }).where(eq(id, fileId)).returning({ id });
    return updated.length > 0;
  }

  async lockByIds(ids: string[]): Promise<FileType[]> {
    return this.db.select().from(fileTable).where(inArray(id, ids)).orderBy(asc(id)).for("update");
  }

  async listTargets(fileId: string): Promise<FileTargetType[]> {
    const links = await this.db.select().from(fileLinkTable).where(eq(fileLinkTable.fileId, fileId));
    return links.flatMap((link) =>
      Object.values(FileTarget).flatMap((type) => {
        const targetId = link[TARGET_FIELDS[type]];
        return targetId === null ? [] : [{ type, id: targetId }];
      }),
    );
  }

  async listByTargets(type: FileTargetNameType, ids: string[]): Promise<{ targetId: string; file: FileDtoType }[]> {
    const targetId = fileLinkTable[TARGET_FIELDS[type]];
    const rows = await this.db
      .select({ targetId, file: { id, name, contentType, size } })
      .from(fileLinkTable)
      .innerJoin(fileTable, eq(id, fileLinkTable.fileId))
      .where(inArray(targetId, ids))
      .orderBy(asc(fileLinkTable.position), asc(fileLinkTable.id));
    return rows.flatMap((row) => (row.targetId === null ? [] : [{ ...row, targetId: row.targetId }]));
  }

  async setOwner(ids: string[], ownerId: string): Promise<void> {
    await this.db.update(fileTable).set({ ownerId }).where(inArray(id, ids));
  }

  async unlink(target: FileTargetType): Promise<void> {
    await this.db.delete(fileLinkTable).where(eq(fileLinkTable[TARGET_FIELDS[target.type]], target.id));
  }

  async link(target: FileTargetType, fileIds: string[]): Promise<void> {
    if (fileIds.length === 0) {
      return;
    }
    await this.db.insert(fileLinkTable).values(
      fileIds.map((fileId, position) => ({
        id: randomUUID(),
        fileId,
        position,
        [TARGET_FIELDS[target.type]]: target.id,
      })),
    );
  }

  async deleteAbandoned(createdBefore: Date, limit: number): Promise<{ storageKeys: string[] }> {
    const hasNoLinks = notExists(
      this.db.select({ id: fileLinkTable.id }).from(fileLinkTable).where(eq(fileLinkTable.fileId, id)),
    );
    const locked = await this.db
      .select({ id })
      .from(fileTable)
      .where(and(lt(createdAt, createdBefore), hasNoLinks))
      .limit(limit)
      .for("update", { skipLocked: true });

    // A link may have been added while the rows were being locked, so the links are checked again.
    const lockedIds = locked.map((file) => file.id);
    const deleted = await this.db
      .delete(fileTable)
      .where(and(inArray(id, lockedIds), hasNoLinks))
      .returning({ storageKey });
    return { storageKeys: deleted.map((file) => file.storageKey) };
  }
}

type FileTransactionDepsType = {
  db: DatabaseType;
  modules: () => FileAccessSourceType<TransactionType>;
  bindOutbox: (client: DbClientType) => OutboxPortType;
};

export const createFileTransaction =
  ({ db, modules, bindOutbox }: FileTransactionDepsType): FileTransactionType =>
  (work) =>
    db.transaction((tx) =>
      work({
        files: new FileDrizzleRepository(tx),
        access: new FileAccessChecker(modules, tx),
        outbox: bindOutbox(tx),
      }),
    );
