import type { ListMessagesInputType, MessagePageType } from "@workspace/contract/chat/chat.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toMessageDto } from "#src/module/chat/application/mapper/message.mapper";
import type {
  ChatDirectoryType,
  ChatRepositoryType,
  MessageRepositoryType,
} from "#src/module/chat/application/port/chat.port";
import { ChatErrors } from "#src/module/chat/domain/chat.error";

type ListMessagesDepsType = {
  chats: ChatRepositoryType;
  messages: MessageRepositoryType;
  directory: Pick<ChatDirectoryType, "findUsers">;
};

export class ListMessagesUseCase {
  constructor(private readonly deps: ListMessagesDepsType) {}

  async execute(
    { workspace }: ScopeType,
    { id: chatId, before, limit }: ListMessagesInputType,
  ): Promise<MessagePageType> {
    const { chats, messages, directory } = this.deps;
    if (!(await chats.findForMember(chatId, workspace.userId))) {
      throw ChatErrors.notFound();
    }

    const rows = await messages.listByChat({ chatId, before, limit: limit + 1 });
    const page = rows.slice(0, limit);
    const authorIds = new Set(page.flatMap(({ authorId }) => authorId ?? []));
    const authors = await directory.findUsers([...authorIds]);
    return {
      items: page.map((message) =>
        toMessageDto(message, { workspace, author: authors.find(({ userId }) => userId === message.authorId) }),
      ),
      nextBefore: rows.length > limit ? (page.at(-1)?.position ?? null) : null,
    };
  }
}
