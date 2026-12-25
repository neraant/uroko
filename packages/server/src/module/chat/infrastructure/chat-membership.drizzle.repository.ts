import { randomUUID } from "node:crypto";
import type { DbClientType } from "@workspace/database/client";
import { chatMemberTable, chatTable, messageTable } from "@workspace/database/schema/chat.schema";
import { and, eq, max, notInArray, sql } from "drizzle-orm";
import type { ChatMembershipRepositoryType } from "#src/module/chat/application/port/chat.port";
import type { ChatType } from "#src/module/chat/domain/chat.entity";

export class ChatMembershipDrizzleRepository implements ChatMembershipRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async lockTutor(tutorId: string): Promise<void> {
    await this.db.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${`chat.tutor:${tutorId}`}, 0))`);
  }

  async findChat(chatId: string): Promise<ChatType | null> {
    const [chat] = await this.db
      .select({
        id: chatTable.id,
        tutorId: chatTable.tutorId,
        studentId: chatTable.studentId,
        groupId: chatTable.groupId,
      })
      .from(chatTable)
      .where(eq(chatTable.id, chatId));
    return chat ?? null;
  }

  async findDirectChat(studentId: string): Promise<string | null> {
    return this.findId(eq(chatTable.studentId, studentId));
  }

  async findGroupChat(groupId: string): Promise<string | null> {
    return this.findId(eq(chatTable.groupId, groupId));
  }

  async openDirectChat({ tutorId, studentId }: { tutorId: string; studentId: string }): Promise<string> {
    await this.db.insert(chatTable).values({ id: randomUUID(), tutorId, studentId }).onConflictDoNothing();
    const chatId = await this.findDirectChat(studentId);
    if (!chatId) {
      throw new Error("The chat disappeared right after it was opened");
    }
    return chatId;
  }

  async openGroupChat({ tutorId, groupId }: { tutorId: string; groupId: string }): Promise<string> {
    await this.db.insert(chatTable).values({ id: randomUUID(), tutorId, groupId }).onConflictDoNothing();
    const chatId = await this.findGroupChat(groupId);
    if (!chatId) {
      throw new Error("The chat disappeared right after it was opened");
    }
    return chatId;
  }

  async addMember(chatId: string, userId: string): Promise<void> {
    const chat = await this.findChat(chatId);
    const lastReadPosition =
      chat?.studentId !== null && chat?.studentId !== undefined
        ? await this.lastOwnPosition(chatId, userId)
        : await this.newestPosition(chatId);
    await this.db.insert(chatMemberTable).values({ chatId, userId, lastReadPosition }).onConflictDoNothing();
  }

  async replaceMembers(chatId: string, userIds: string[]): Promise<void> {
    const uniqueIds = [...new Set(userIds)];
    if (uniqueIds.length === 0) {
      await this.db.delete(chatMemberTable).where(eq(chatMemberTable.chatId, chatId));
      return;
    }
    await this.db
      .delete(chatMemberTable)
      .where(and(eq(chatMemberTable.chatId, chatId), notInArray(chatMemberTable.userId, uniqueIds)));
    for (const userId of uniqueIds) {
      await this.addMember(chatId, userId);
    }
  }

  async listMemberIds(chatId: string): Promise<string[]> {
    const members = await this.db
      .select({ userId: chatMemberTable.userId })
      .from(chatMemberTable)
      .where(eq(chatMemberTable.chatId, chatId));
    return members.map(({ userId }) => userId);
  }

  async listChatIds({ tutorId, userId }: { tutorId: string; userId: string }): Promise<string[]> {
    const chats = await this.db
      .select({ id: chatTable.id })
      .from(chatMemberTable)
      .innerJoin(chatTable, eq(chatTable.id, chatMemberTable.chatId))
      .where(and(eq(chatTable.tutorId, tutorId), eq(chatMemberTable.userId, userId)));
    return chats.map(({ id }) => id);
  }

  private async lastOwnPosition(chatId: string, userId: string): Promise<number> {
    const [row] = await this.db
      .select({ position: max(messageTable.position) })
      .from(messageTable)
      .where(and(eq(messageTable.chatId, chatId), eq(messageTable.authorId, userId)));
    return row?.position ?? 0;
  }

  private async newestPosition(chatId: string): Promise<number> {
    const [row] = await this.db
      .select({ position: max(messageTable.position) })
      .from(messageTable)
      .where(eq(messageTable.chatId, chatId));
    return row?.position ?? 0;
  }

  private async findId(owner: ReturnType<typeof eq>): Promise<string | null> {
    const [chat] = await this.db.select({ id: chatTable.id }).from(chatTable).where(owner);
    return chat?.id ?? null;
  }
}
