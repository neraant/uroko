import type { ChatMembershipRepositoryType, StudentChatsType } from "#src/module/chat/application/port/chat.port";

export class ChatMembershipService {
  constructor(private readonly memberships: ChatMembershipRepositoryType) {}

  async openGroupChat({ tutorId, groupId }: { tutorId: string; groupId: string }): Promise<string> {
    const chatId = await this.memberships.openGroupChat({ tutorId, groupId });
    await this.memberships.addMember(chatId, tutorId);
    return chatId;
  }

  async syncStudent({ studentId, tutorId, userId, isConnected, groupIds }: StudentChatsType): Promise<void> {
    if (userId === null) {
      return;
    }

    const chatIds = isConnected ? await this.openChats({ studentId, tutorId, groupIds }) : [];
    await this.memberships.keepOnly({ tutorId, userId, chatIds });
    for (const chatId of chatIds) {
      await this.memberships.addMember(chatId, userId);
    }
  }

  private async openChats({ studentId, tutorId, groupIds }: Omit<StudentChatsType, "userId" | "isConnected">) {
    const directChatId = await this.memberships.openDirectChat({ tutorId, studentId });
    await this.memberships.addMember(directChatId, tutorId);
    const chatIds = [directChatId];
    for (const groupId of groupIds) {
      chatIds.push(await this.openGroupChat({ tutorId, groupId }));
    }
    return chatIds;
  }
}
