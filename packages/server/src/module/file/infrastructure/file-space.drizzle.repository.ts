import type { DbClientType } from "@workspace/database/client";
import { fileLinkTable } from "@workspace/database/schema/file-link.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { and, eq, exists, sum } from "drizzle-orm";
import type { FileSpaceRepositoryType } from "#src/module/file/application/port/used-space.port";

export class FileSpaceDrizzleRepository implements FileSpaceRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async sumAttachedFiles(ownerId: string): Promise<number> {
    const links = this.db
      .select({ id: fileLinkTable.id })
      .from(fileLinkTable)
      .where(eq(fileLinkTable.fileId, fileTable.id));
    const [row] = await this.db
      .select({ bytes: sum(fileTable.size).mapWith(Number) })
      .from(fileTable)
      .where(and(eq(fileTable.ownerId, ownerId), exists(links)));
    return row?.bytes ?? 0;
  }
}
