import type { NotificationContentType } from "@workspace/contract/notification/notification.schema";
import type { DbClientType } from "@workspace/database/client";
import { notificationTable } from "@workspace/database/schema/notification.schema";
import { and, desc, eq, inArray } from "drizzle-orm";

export class NotificationTimeDrizzleRepository {
  constructor(private readonly db: DbClientType) {}

  /** When the last notification of the type was created for each student card. A card without one is not in the map. */
  async listLastCreated(type: NotificationContentType["type"], studentIds: string[]): Promise<Map<string, Date>> {
    const { studentId, createdAt } = notificationTable;
    const rows = await this.db
      .selectDistinctOn([studentId], { studentId, createdAt })
      .from(notificationTable)
      .where(and(eq(notificationTable.type, type), inArray(studentId, studentIds)))
      .orderBy(studentId, desc(createdAt));
    return new Map(rows.flatMap((row) => (row.studentId === null ? [] : [[row.studentId, row.createdAt]])));
  }
}
