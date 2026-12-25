import { ChatKind, type ChatListDtoType } from "@workspace/contract/chat/chat.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { readChatTitles } from "#src/module/chat/application/chat.titles";
import type { ChatDirectoryType, ChatRepositoryType } from "#src/module/chat/application/port/chat.port";

export class ListChatsUseCase {
  constructor(
    private readonly chats: ChatRepositoryType,
    private readonly directory: ChatDirectoryType,
  ) {}

  async execute({ workspace }: ScopeType): Promise<ChatListDtoType> {
    const chats = await this.chats.listByMember(workspace.userId);
    const titles = await readChatTitles(this.directory, { chats, viewerId: workspace.userId });

    return {
      items: chats.map(({ id, groupId, lastMessage, unreadCount }) => ({
        id,
        kind: groupId === null ? ChatKind.Direct : ChatKind.Group,
        title: titles.get(id) ?? "",
        lastMessage: lastMessage && {
          isOwn: lastMessage.authorId === workspace.userId,
          text: lastMessage.text,
          createdAt: lastMessage.createdAt,
        },
        unreadCount,
      })),
    };
  }
}
