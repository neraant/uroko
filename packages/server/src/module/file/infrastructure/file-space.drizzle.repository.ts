import type { DbClientType } from "@workspace/database/client";
import { fileTable } from "@workspace/database/schema/file.schema";
import { and, eq, sum } from "drizzle-orm";
import type { FileSpaceRepositoryType } from "#src/module/file/application/port/used-space.port";

export class FileSpaceDrizzleRepository implements FileSpaceRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async sumReadyFiles(ownerId: string): Promise<number> {
    const [row] = await this.db
      .select({ bytes: sum(fileTable.size).mapWith(Number) })
      .from(fileTable)
      .where(and(eq(fileTable.ownerId, ownerId), eq(fileTable.status, "ready")));
    return row?.bytes ?? 0;
  }
}
