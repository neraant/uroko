import { openMemberChat, readMessageWindow } from "#src/module/chat/application/chat.access";
import { readChatTitles } from "#src/module/chat/application/chat.titles";
import type {
  ChatDirectoryType,
  ChatRepositoryType,
  SentRangeType,
  UnreadMessageType,
  UnreadRepositoryType,
} from "#src/module/chat/application/port/chat.port";
import { VisibleChatsQuery } from "#src/module/chat/application/visible-chats.query";
import { isInWindow, type MessageWindowType } from "#src/module/chat/domain/chat.entity";

export class UnreadQuery {
  constructor(
    private readonly chats: ChatRepositoryType,
    private readonly unread: UnreadRepositoryType,
    private readonly directory: ChatDirectoryType,
  ) {}

  async listUncheckedMessages(range: SentRangeType): Promise<UnreadMessageType[]> {
    return this.unread.listUnread(range);
  }

  async keepVisible(messages: UnreadMessageType[]): Promise<UnreadMessageType[]> {
    const windows = new Map<string, MessageWindowType | null>();
    const visible = [];
    for (const message of messages) {
      const key = `${message.chatId}:${message.userId}`;
      const window = windows.has(key) ? windows.get(key) : await this.readWindow(message);
      windows.set(key, window ?? null);
      if (window && isInWindow(message, window)) {
        visible.push(message);
      }
    }
    return visible;
  }

  async listChats(userId: string): Promise<{ id: string; name: string; unreadCount: number }[]> {
    const chats = await new VisibleChatsQuery(this.chats, this.directory).list(userId);
    const unread = chats.filter(({ unreadCount }) => unreadCount > 0);
    const titles = await readChatTitles(this.directory, { chats: unread, viewerId: userId });
    return unread.map(({ id, unreadCount }) => ({ id, name: titles.get(id)?.title ?? "", unreadCount }));
  }

  private async readWindow({ chatId, userId }: UnreadMessageType): Promise<MessageWindowType | null> {
    const chat = await openMemberChat(this.chats, this.directory, { chatId, userId });
    return chat && readMessageWindow(this.chats, this.directory, { chat, userId });
  }
}
