import { randomUUID } from "node:crypto";
import type { DbClientType } from "@workspace/database/client";
import { chatMemberTable, chatTable, messageTable } from "@workspace/database/schema/chat.schema";
import { and, eq, inArray, max, notInArray, sql } from "drizzle-orm";
import type { ChatMembershipRepositoryType } from "#src/module/chat/application/port/chat.port";

export class ChatMembershipDrizzleRepository implements ChatMembershipRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async lockStudent(studentId: string): Promise<void> {
    await this.db.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${`chat.student:${studentId}`}, 0))`);
  }

  async openDirectChat({ tutorId, studentId }: { tutorId: string; studentId: string }): Promise<string> {
    await this.db.insert(chatTable).values({ id: randomUUID(), tutorId, studentId }).onConflictDoNothing();
    return this.findId(eq(chatTable.studentId, studentId));
  }

  async openGroupChat({ tutorId, groupId }: { tutorId: string; groupId: string }): Promise<string> {
    await this.db.insert(chatTable).values({ id: randomUUID(), tutorId, groupId }).onConflictDoNothing();
    return this.findId(eq(chatTable.groupId, groupId));
  }

  async addMember(chatId: string, userId: string): Promise<void> {
    const [newest] = await this.db
      .select({ position: max(messageTable.position) })
      .from(messageTable)
      .where(eq(messageTable.chatId, chatId));
    await this.db
      .insert(chatMemberTable)
      .values({ chatId, userId, lastReadPosition: newest?.position ?? 0 })
      .onConflictDoNothing();
  }

  async keepOnly({ tutorId, userId, chatIds }: { tutorId: string; userId: string; chatIds: string[] }): Promise<void> {
    const tutorChats = this.db.select({ id: chatTable.id }).from(chatTable).where(eq(chatTable.tutorId, tutorId));
    await this.db
      .delete(chatMemberTable)
      .where(
        and(
          eq(chatMemberTable.userId, userId),
          inArray(chatMemberTable.chatId, tutorChats),
          notInArray(chatMemberTable.chatId, chatIds),
        ),
      );
  }

  private async findId(owner: ReturnType<typeof eq>): Promise<string> {
    const [chat] = await this.db.select({ id: chatTable.id }).from(chatTable).where(owner);
    if (!chat) {
      throw new Error("The chat disappeared right after it was opened");
    }
    return chat.id;
  }
}
