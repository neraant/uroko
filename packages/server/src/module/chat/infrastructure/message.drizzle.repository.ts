import type { DbClientType } from "@workspace/database/client";
import { messageLinkTable, messageTable } from "@workspace/database/schema/chat.schema";
import { fileLinkTable } from "@workspace/database/schema/file-link.schema";
import { and, asc, desc, eq, exists, gte, inArray, lt, lte, or } from "drizzle-orm";
import type {
  ListMessagesQueryType,
  MessageRepositoryType,
  NewMessageType,
} from "#src/module/chat/application/port/chat.port";
import type { MessageType } from "#src/module/chat/domain/chat.entity";

const { id, chatId, position, authorId, text, createdAt } = messageTable;
const messageColumns = { id, chatId, position, authorId, text, createdAt };

export class MessageDrizzleRepository implements MessageRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insertIfNew(message: NewMessageType): Promise<boolean> {
    const { rowCount } = await this.db
      .insert(messageTable)
      .values(message)
      .onConflictDoNothing({ target: messageTable.id });
    return rowCount === 1;
  }

  async addLinks(messageId: string, links: string[]): Promise<void> {
    if (links.length > 0) {
      await this.db.insert(messageLinkTable).values(links.map((url, index) => ({ messageId, position: index, url })));
    }
  }

  async listLinks(messageIds: string[]): Promise<Map<string, string[]>> {
    const { messageId, url } = messageLinkTable;
    const rows = await this.db
      .select({ messageId, url })
      .from(messageLinkTable)
      .where(inArray(messageId, messageIds))
      .orderBy(asc(messageLinkTable.position));
    const byMessage = new Map<string, string[]>(messageIds.map((message) => [message, []]));
    for (const row of rows) {
      byMessage.get(row.messageId)?.push(row.url);
    }
    return byMessage;
  }

  async findById(messageId: string): Promise<MessageType | null> {
    const [message] = await this.db.select(messageColumns).from(messageTable).where(eq(id, messageId));
    return message ?? null;
  }

  async listByChat(query: ListMessagesQueryType): Promise<MessageType[]> {
    return this.db
      .select(messageColumns)
      .from(messageTable)
      .where(
        and(
          eq(chatId, query.chatId),
          query.before === undefined ? undefined : lt(position, query.before),
          query.since === undefined ? undefined : gte(createdAt, query.since),
          query.until === undefined ? undefined : lte(createdAt, query.until),
          query.hasMaterials ? this.hasMaterials() : undefined,
        ),
      )
      .orderBy(desc(position))
      .limit(query.limit);
  }

  private hasMaterials() {
    const links = this.db.select().from(messageLinkTable).where(eq(messageLinkTable.messageId, id));
    const files = this.db.select().from(fileLinkTable).where(eq(fileLinkTable.messageId, id));
    return or(exists(links), exists(files));
  }
}
