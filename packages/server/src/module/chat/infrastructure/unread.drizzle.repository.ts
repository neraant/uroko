import type { DbClientType } from "@workspace/database/client";
import { chatMemberTable, messageTable } from "@workspace/database/schema/chat.schema";
import { and, asc, eq, gt, isNull, lte, sql } from "drizzle-orm";
import type {
  SentRangeType,
  UnreadMessageType,
  UnreadRepositoryType,
} from "#src/module/chat/application/port/chat.port";

const { id, chatId, position, authorId, deletedAt, createdAt } = messageTable;

export class UnreadDrizzleRepository implements UnreadRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async listUnread({ after, until }: SentRangeType): Promise<UnreadMessageType[]> {
    return this.db
      .select({ id, chatId, createdAt, userId: chatMemberTable.userId })
      .from(messageTable)
      .innerJoin(chatMemberTable, eq(chatMemberTable.chatId, chatId))
      .where(
        and(
          gt(createdAt, after),
          lte(createdAt, until),
          gt(position, chatMemberTable.lastReadPosition),
          isNull(deletedAt),
          sql`${authorId} IS DISTINCT FROM ${chatMemberTable.userId}`,
        ),
      )
      .orderBy(asc(createdAt), asc(position));
  }
}
