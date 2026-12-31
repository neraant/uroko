import { type NotificationContentType, notificationSchema } from "@workspace/contract/notification/notification.schema";
import type { DbClientType } from "@workspace/database/client";
import { notificationTable } from "@workspace/database/schema/notification.schema";
import { and, count, desc, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import type {
  NotificationRepositoryType,
  RecipientType,
  SavedNotificationType,
} from "#src/module/notification/application/port/notification.port";
import type { NewNotificationType } from "#src/module/notification/application/port/notify.port";
import type { KeysetType } from "#src/shared/pagination/keyset.cursor";

const { id: idColumn, userId, studentId, uniqueKey, readAt, createdAt } = notificationTable;

const isUnread = isNull(readAt);
const isVisibleTo = (recipient: RecipientType) =>
  and(eq(userId, recipient.userId), or(isNull(studentId), inArray(studentId, recipient.ownStudentIds)));

export class NotificationDrizzleRepository implements NotificationRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insertIfNew(id: string, notification: NewNotificationType): Promise<boolean> {
    const { rowCount } = await this.db
      .insert(notificationTable)
      .values({ id, ...notification })
      .onConflictDoNothing({ target: [userId, uniqueKey] });
    return rowCount === 1;
  }

  async find(id: string): Promise<SavedNotificationType | null> {
    const [row] = await this.db.select().from(notificationTable).where(eq(idColumn, id));
    return row ? toNotification(row) : null;
  }

  async list(
    recipient: RecipientType,
    { after, limit }: { after?: KeysetType; limit: number },
  ): Promise<SavedNotificationType[]> {
    const rows = await this.db
      .select()
      .from(notificationTable)
      .where(
        and(
          isVisibleTo(recipient),
          after &&
            sql`(${createdAt}, ${idColumn}) < (${after.createdAt.toISOString()}::timestamptz, ${after.id}::uuid)`,
        ),
      )
      .orderBy(desc(createdAt), desc(idColumn))
      .limit(limit);
    return rows.map(toNotification);
  }

  async listLastCreated(type: NotificationContentType["type"], studentIds: string[]): Promise<Map<string, Date>> {
    const rows = await this.db
      .selectDistinctOn([studentId], { studentId, createdAt })
      .from(notificationTable)
      .where(and(eq(notificationTable.type, type), inArray(studentId, studentIds)))
      .orderBy(studentId, desc(createdAt));
    return new Map(rows.flatMap((row) => (row.studentId === null ? [] : [[row.studentId, row.createdAt]])));
  }

  async listLastCreatedOfUsers(type: NotificationContentType["type"], userIds: string[]): Promise<Map<string, Date>> {
    const rows = await this.db
      .selectDistinctOn([userId], { userId, createdAt })
      .from(notificationTable)
      .where(and(eq(notificationTable.type, type), inArray(userId, userIds)))
      .orderBy(userId, desc(createdAt));
    return new Map(rows.map((row) => [row.userId, row.createdAt]));
  }

  async countUnread(recipient: RecipientType): Promise<number> {
    const [row] = await this.db
      .select({ total: count() })
      .from(notificationTable)
      .where(and(isVisibleTo(recipient), isUnread));
    return row?.total ?? 0;
  }

  async markRead(recipient: RecipientType, id: string): Promise<"marked" | "unchanged" | "missing"> {
    const isTarget = and(isVisibleTo(recipient), eq(idColumn, id));
    const { rowCount } = await this.db
      .update(notificationTable)
      .set({ readAt: new Date() })
      .where(and(isTarget, isUnread));
    if (rowCount === 1) {
      return "marked";
    }
    return (await this.db.$count(notificationTable, isTarget)) === 1 ? "unchanged" : "missing";
  }

  async markAllRead(recipient: RecipientType, until: Date): Promise<boolean> {
    const { rowCount } = await this.db
      .update(notificationTable)
      .set({ readAt: new Date() })
      .where(and(isVisibleTo(recipient), isUnread, lte(createdAt, until)));
    return (rowCount ?? 0) > 0;
  }
}

function toNotification({ type, data, ...row }: typeof notificationTable.$inferSelect): SavedNotificationType {
  return {
    id: row.id,
    userId: row.userId,
    studentId: row.studentId,
    content: notificationSchema.parse({ type, data }),
    readAt: row.readAt,
    createdAt: row.createdAt,
  };
}
