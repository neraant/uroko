import type { ChatRepositoryType } from "#src/module/chat/application/port/chat.port";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

/**
 * Tells open tabs to load the chats again. The event goes to each user's own channel, so someone who has lost access
 * stops getting it at once.
 */
export class ChatNotifier {
  constructor(
    private readonly chats: ChatRepositoryType,
    private readonly realtime: Pick<RealtimePortType, "publish">,
  ) {}

  async notifyMembers(chatId: string): Promise<void> {
    await this.notifyUsers(await this.chats.listMemberIds(chatId));
  }

  async notifyUsers(userIds: string[]): Promise<void> {
    await Promise.all(userIds.map((userId) => this.realtime.publish(`user:${userId}`, { type: "chat.changed" })));
  }
}
