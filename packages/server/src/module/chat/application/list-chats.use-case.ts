import { ChatKind, type ChatListDtoType } from "@workspace/contract/chat/chat.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { readChatTitles } from "#src/module/chat/application/chat.titles";
import type { ChatDirectoryType, ChatFilesType, ChatRepositoryType } from "#src/module/chat/application/port/chat.port";
import { VisibleChatsQuery } from "#src/module/chat/application/visible-chats.query";
import { FileTarget } from "#src/shared/file/file.port";

export class ListChatsUseCase {
  constructor(
    private readonly chats: ChatRepositoryType,
    private readonly directory: ChatDirectoryType,
    private readonly files: ChatFilesType,
  ) {}

  async execute({ workspace }: ScopeType): Promise<ChatListDtoType> {
    const visible = await new VisibleChatsQuery(this.chats, this.directory).list(workspace.userId);
    const titles = await readChatTitles(this.directory, { chats: visible, viewerId: workspace.userId });
    const files = await this.files.listFiles(
      FileTarget.Message,
      visible.flatMap(({ lastMessage }) => lastMessage?.id ?? []),
    );

    return {
      items: visible.map(({ id, groupId, lastMessage, unreadCount }) => ({
        id,
        kind: groupId === null ? ChatKind.Direct : ChatKind.Group,
        title: titles.get(id)?.title ?? "",
        tutorName: titles.get(id)?.tutorName ?? null,
        lastMessage: lastMessage && {
          isOwn: lastMessage.authorId === workspace.userId,
          text: lastMessage.text,
          fileNames: files.get(lastMessage.id)?.map(({ name }) => name) ?? [],
          createdAt: lastMessage.createdAt,
        },
        unreadCount,
      })),
    };
  }
}
