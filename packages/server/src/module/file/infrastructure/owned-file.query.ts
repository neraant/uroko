import type { DatabaseType, TransactionType } from "@workspace/database/client";
import { fileLinkTable } from "@workspace/database/schema/file-link.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { and, eq, exists } from "drizzle-orm";
import type { FileType } from "#src/module/file/domain/file.entity";

export const countAttachedFiles = (db: DatabaseType, ownerId: string): Promise<number> => {
  const links = db.select({ id: fileLinkTable.id }).from(fileLinkTable).where(eq(fileLinkTable.fileId, fileTable.id));
  return db.$count(fileTable, and(eq(fileTable.ownerId, ownerId), exists(links)));
};

export const lockOwnedFiles = (
  tx: TransactionType,
  ownerId: string,
): Promise<Pick<FileType, "storageKey" | "status">[]> =>
  tx
    .select({ storageKey: fileTable.storageKey, status: fileTable.status })
    .from(fileTable)
    .where(eq(fileTable.ownerId, ownerId))
    .for("update");
