import type { MessageDtoType, SendMessageInputType } from "@workspace/contract/chat/chat.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toMessageDto } from "#src/module/chat/application/mapper/message.mapper";
import type { ChatTransactionType } from "#src/module/chat/application/port/chat.port";
import { ChatErrors } from "#src/module/chat/domain/chat.error";

export class SendMessageUseCase {
  constructor(private readonly transaction: ChatTransactionType) {}

  async execute(scope: ScopeType, { id: chatId, messageId, text }: SendMessageInputType): Promise<MessageDtoType> {
    const authorId = scope.actor.userId;
    return this.transaction(async ({ chats, messages }) => {
      if (!(await chats.lockForMember(chatId, scope.workspace.userId))) {
        throw ChatErrors.notFound();
      }

      await messages.insertOnce({ id: messageId, chatId, authorId, text });
      const message = await messages.findById(messageId);
      if (message?.chatId !== chatId || message.authorId !== authorId) {
        throw ChatErrors.messageIdTaken();
      }
      return toMessageDto(scope, message);
    });
  }
}
