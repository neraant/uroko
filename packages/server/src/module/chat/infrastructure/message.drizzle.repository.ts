import type { DbClientType } from "@workspace/database/client";
import { messageTable } from "@workspace/database/schema/chat.schema";
import { and, desc, eq, gte, lt, lte } from "drizzle-orm";
import type {
  MessageRepositoryType,
  MessageWindowType,
  NewMessageType,
} from "#src/module/chat/application/port/chat.port";
import type { MessageType } from "#src/module/chat/domain/chat.entity";

const { id, chatId, position, authorId, text, createdAt } = messageTable;
const messageColumns = { id, chatId, position, authorId, text, createdAt };

export class MessageDrizzleRepository implements MessageRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insertOnce(message: NewMessageType): Promise<void> {
    await this.db.insert(messageTable).values(message).onConflictDoNothing({ target: messageTable.id });
  }

  async findById(messageId: string): Promise<MessageType | null> {
    const [message] = await this.db.select(messageColumns).from(messageTable).where(eq(id, messageId));
    return message ?? null;
  }

  async listByChat(
    query: { chatId: string; before?: number; limit: number } & MessageWindowType,
  ): Promise<MessageType[]> {
    return this.db
      .select(messageColumns)
      .from(messageTable)
      .where(
        and(
          eq(chatId, query.chatId),
          query.before === undefined ? undefined : lt(position, query.before),
          query.since === undefined ? undefined : gte(createdAt, query.since),
          query.until === undefined ? undefined : lte(createdAt, query.until),
        ),
      )
      .orderBy(desc(position))
      .limit(query.limit);
  }
}
