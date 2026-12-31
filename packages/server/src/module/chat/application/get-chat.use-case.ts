import { type ChatDtoType, ChatKind, type GetChatInputType } from "@workspace/contract/chat/chat.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { canWrite, openMemberChat } from "#src/module/chat/application/chat.access";
import { readChatTitles } from "#src/module/chat/application/chat.titles";
import type { ChatDirectoryType, ChatRepositoryType } from "#src/module/chat/application/port/chat.port";
import { ChatErrors } from "#src/module/chat/domain/chat.error";

export class GetChatUseCase {
  constructor(
    private readonly chats: ChatRepositoryType,
    private readonly directory: ChatDirectoryType,
  ) {}

  async execute({ workspace }: ScopeType, { id }: GetChatInputType): Promise<ChatDtoType> {
    const { userId } = workspace;
    const chat = await openMemberChat(this.chats, this.directory, { chatId: id, userId });
    if (!chat) {
      throw ChatErrors.notFound();
    }

    const isDirect = chat.groupId === null;
    const titles = await readChatTitles(this.directory, { chats: [chat], viewerId: userId });
    return {
      id,
      kind: isDirect ? ChatKind.Direct : ChatKind.Group,
      title: titles.get(id)?.title ?? "",
      readPosition: isDirect ? await this.chats.findOthersReadPosition(id, userId) : null,
      canWrite: await canWrite(this.directory, { chat, userId }),
    };
  }
}
