import type { DatabaseType } from "@workspace/database/client";
import { chatTable, messageTable } from "@workspace/database/schema/chat.schema";
import { and, eq, inArray, isNull } from "drizzle-orm";

export const countMessagesOfTutor = (db: DatabaseType, tutorId: string): Promise<number> => {
  const chats = db.select({ id: chatTable.id }).from(chatTable).where(eq(chatTable.tutorId, tutorId));
  return db.$count(messageTable, and(inArray(messageTable.chatId, chats), isNull(messageTable.deletedAt)));
};
