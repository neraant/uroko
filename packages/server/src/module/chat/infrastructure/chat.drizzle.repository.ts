import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { chatMemberTable, chatTable, messageTable } from "@workspace/database/schema/chat.schema";
import { and, count, desc, eq, getTableColumns, gt, gte, isNull, lt, lte, max, ne, sql } from "drizzle-orm";
import type {
  ChatRepositoryType,
  ChatSummaryType,
  ChatTransactionPortsType,
  ChatTransactionType,
} from "#src/module/chat/application/port/chat.port";
import type { ChatType, MessageWindowType } from "#src/module/chat/domain/chat.entity";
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

  async findIdForMember(
    { studentId, groupId }: Pick<ChatType, "studentId" | "groupId">,
    userId: string,
  ): Promise<string | null> {
    const [chat] = await this.db
      .select({ id: chatTable.id })
      .from(chatTable)
      .innerJoin(chatMemberTable, eq(chatMemberTable.chatId, chatTable.id))
      .where(
        and(
          eq(chatMemberTable.userId, userId),
          studentId === null ? isNull(chatTable.studentId) : eq(chatTable.studentId, studentId),
          groupId === null ? isNull(chatTable.groupId) : eq(chatTable.groupId, groupId),
        ),
      );
    return chat?.id ?? null;
  }

  async findMember(chatId: string, userId: string) {
    const [member] = await this.db
      .select({
        userId: chatMemberTable.userId,
        createdAt: chatMemberTable.createdAt,
        lastReadPosition: chatMemberTable.lastReadPosition,
      })
      .from(chatMemberTable)
      .where(and(eq(chatMemberTable.chatId, chatId), eq(chatMemberTable.userId, userId)));
    return member ?? null;
  }

  async listByMember(userId: string): Promise<ChatSummaryType[]> {
    return this.selectSummaries(eq(chatMemberTable.userId, userId), {});
  }

  async summarizeForMember(chatId: string, userId: string, window: MessageWindowType): Promise<ChatSummaryType | null> {
    const [chat] = await this.selectSummaries(
      and(eq(chatMemberTable.userId, userId), eq(chatTable.id, chatId)),
      window,
    );
    return chat ?? null;
  }

  private selectSummaries(filter: ReturnType<typeof eq> | ReturnType<typeof and>, window: MessageWindowType) {
    const { id, authorId, text, createdAt, position } = messageTable;
    const last = this.db
      .select({ id, authorId, text, createdAt })
      .from(messageTable)
      .where(and(eq(messageTable.chatId, chatTable.id), inWindow(window)))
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
          inWindow(window),
        ),
      )
      .as("unread");

    return this.db
      .select({
        ...chatColumns,
        lastMessage: { id: last.id, authorId: last.authorId, text: last.text, createdAt: last.createdAt },
        unreadCount: unread.total,
      })
      .from(chatMemberTable)
      .innerJoin(chatTable, eq(chatTable.id, chatMemberTable.chatId))
      .leftJoinLateral(last, sql`true`)
      .innerJoinLateral(unread, sql`true`)
      .where(filter)
      .orderBy(desc(sql`coalesce(${last.createdAt}, ${openedAt})`), desc(chatTable.id));
  }

  async findOthersReadPosition(chatId: string, userId: string): Promise<number> {
    const [row] = await this.db
      .select({ position: max(chatMemberTable.lastReadPosition) })
      .from(chatMemberTable)
      .where(and(eq(chatMemberTable.chatId, chatId), ne(chatMemberTable.userId, userId)));
    return row?.position ?? 0;
  }

  async markRead({
    chatId,
    userId,
    position,
    ...window
  }: { chatId: string; userId: string; position: number } & MessageWindowType): Promise<boolean> {
    const newest = this.db
      .select({ position: max(messageTable.position) })
      .from(messageTable)
      .where(and(eq(messageTable.chatId, chatId), inWindow(window)));
    const readPosition = sql`least(${position}::bigint, coalesce((${newest}), 0))`;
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

function inWindow({ since, until }: MessageWindowType) {
  return and(
    since === undefined ? undefined : gte(messageTable.createdAt, since),
    until === undefined ? undefined : lte(messageTable.createdAt, until),
  );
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
