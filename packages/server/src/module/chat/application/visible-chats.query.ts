import { canOpenChat, readMessageWindow } from "#src/module/chat/application/chat.access";
import type { ChatAccessType, ChatRepositoryType, ChatSummaryType } from "#src/module/chat/application/port/chat.port";

export class VisibleChatsQuery {
  constructor(
    private readonly chats: ChatRepositoryType,
    private readonly students: ChatAccessType,
  ) {}

  async list(userId: string): Promise<ChatSummaryType[]> {
    const visible = [];
    for (const chat of await this.chats.listByMember(userId)) {
      if (!(await canOpenChat(this.students, { chat, userId }))) {
        continue;
      }
      const window = await readMessageWindow(this.chats, this.students, { chat, userId });
      const summary =
        window.since === undefined && window.until === undefined
          ? chat
          : ((await this.chats.summarizeForMember(chat.id, userId, window)) ?? chat);
      visible.push(summary);
    }
    return visible;
  }
}
