import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { chatMemberTable, chatTable, messageTable } from "@workspace/database/schema/chat.schema";
import { and, count, desc, eq, getTableColumns, gt, isNull, lt, max, ne, sql } from "drizzle-orm";
import type {
  ChatRepositoryType,
  ChatSummaryType,
  ChatTransactionPortsType,
  ChatTransactionType,
} from "#src/module/chat/application/port/chat.port";
import type { ChatType } from "#src/module/chat/domain/chat.entity";
import { MessageDrizzleRepository } from "#src/module/chat/infrastructure/message.drizzle.repository";

const { createdAt: openedAt, ...chatColumns } = getTableColumns(chatTable);

export class ChatDrizzleRepository implements ChatRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async lockForMember(chatId: string, userId: string): Promise<ChatType | null> {
    const [chat] = await this.selectForMember(chatId, userId).for("no key update", { of: chatTable });
    return chat ?? null;
  }

  async findForMember(chatId: string, userId: string): Promise<ChatType | null> {
    const [chat] = await this.selectForMember(chatId, userId);
    return chat ?? null;
  }

  async listByMember(userId: string): Promise<ChatSummaryType[]> {
    const { authorId, text, createdAt, position } = messageTable;
    const last = this.db
      .select({ authorId, text, createdAt })
      .from(messageTable)
      .where(eq(messageTable.chatId, chatTable.id))
      .orderBy(desc(position))
      .limit(1)
      .as("last_message");
    const unread = this.db
      .select({ total: count().as("total") })
      .from(messageTable)
      .where(
        and(
          eq(messageTable.chatId, chatTable.id),
          gt(position, chatMemberTable.lastReadPosition),
          isNull(messageTable.deletedAt),
          sql`${authorId} IS DISTINCT FROM ${chatMemberTable.userId}`,
        ),
      )
      .as("unread");

    return this.db
      .select({
        ...chatColumns,
        lastMessage: { authorId: last.authorId, text: last.text, createdAt: last.createdAt },
        unreadCount: unread.total,
      })
      .from(chatMemberTable)
      .innerJoin(chatTable, eq(chatTable.id, chatMemberTable.chatId))
      .leftJoinLateral(last, sql`true`)
      .innerJoinLateral(unread, sql`true`)
      .where(eq(chatMemberTable.userId, userId))
      .orderBy(desc(sql`coalesce(${last.createdAt}, ${openedAt})`), desc(chatTable.id));
  }

  async findOthersReadPosition(chatId: string, userId: string): Promise<number> {
    const [row] = await this.db
      .select({ position: max(chatMemberTable.lastReadPosition) })
      .from(chatMemberTable)
      .where(and(eq(chatMemberTable.chatId, chatId), ne(chatMemberTable.userId, userId)));
    return row?.position ?? 0;
  }

  async markRead({ chatId, userId, position }: { chatId: string; userId: string; position: number }): Promise<boolean> {
    const newest = this.db
      .select({ position: max(messageTable.position) })
      .from(messageTable)
      .where(eq(messageTable.chatId, chatId));
    const readPosition = sql`least(${position}::bigint, (${newest}))`;
    const { rowCount } = await this.db
      .update(chatMemberTable)
      .set({ lastReadPosition: readPosition })
      .where(
        and(
          eq(chatMemberTable.chatId, chatId),
          eq(chatMemberTable.userId, userId),
          lt(chatMemberTable.lastReadPosition, readPosition),
        ),
      );
    return rowCount === 1;
  }

  async listMemberIds(chatId: string): Promise<string[]> {
    const members = await this.db
      .select({ userId: chatMemberTable.userId })
      .from(chatMemberTable)
      .where(eq(chatMemberTable.chatId, chatId));
    return members.map(({ userId }) => userId);
  }

  private selectForMember(chatId: string, userId: string) {
    return this.db
      .select(chatColumns)
      .from(chatTable)
      .innerJoin(chatMemberTable, eq(chatMemberTable.chatId, chatTable.id))
      .where(and(eq(chatTable.id, chatId), eq(chatMemberTable.userId, userId)));
  }
}

export const createChatTransaction =
  (db: DatabaseType, bindOthers: (tx: TransactionType) => ChatTransactionPortsType): ChatTransactionType =>
  (work) =>
    db.transaction((tx) =>
      work({
        chats: new ChatDrizzleRepository(tx),
        messages: new MessageDrizzleRepository(tx),
        ...bindOthers(tx),
      }),
    );
