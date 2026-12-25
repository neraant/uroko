import type { ListMessagesInputType, MessagePageType } from "@workspace/contract/chat/chat.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toMessageDto } from "#src/module/chat/application/mapper/message.mapper";
import type { ChatRepositoryType, MessageRepositoryType } from "#src/module/chat/application/port/chat.port";
import { ChatErrors } from "#src/module/chat/domain/chat.error";

export class ListMessagesUseCase {
  constructor(
    private readonly chats: ChatRepositoryType,
    private readonly messages: MessageRepositoryType,
  ) {}

  async execute(scope: ScopeType, { id: chatId, before, limit }: ListMessagesInputType): Promise<MessagePageType> {
    if (!(await this.chats.findForMember(chatId, scope.workspace.userId))) {
      throw ChatErrors.notFound();
    }

    const rows = await this.messages.listByChat({ chatId, before, limit: limit + 1 });
    const items = rows.slice(0, limit).map((message) => toMessageDto(scope, message));
    return { items, nextBefore: rows.length > limit ? (items.at(-1)?.position ?? null) : null };
  }
}
