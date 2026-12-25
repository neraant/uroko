import type { MessageDtoType, SendMessageInputType } from "@workspace/contract/chat/chat.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { canWrite, openMemberChat } from "#src/module/chat/application/chat.access";
import type { ChatNotifier } from "#src/module/chat/application/chat.notifier";
import { toMessageDto } from "#src/module/chat/application/mapper/message.mapper";
import type { ChatTransactionType } from "#src/module/chat/application/port/chat.port";
import { ChatErrors } from "#src/module/chat/domain/chat.error";

export class SendMessageUseCase {
  constructor(
    private readonly transaction: ChatTransactionType,
    private readonly notifier: ChatNotifier,
  ) {}

  async execute(
    { actor, workspace }: ScopeType,
    { id: chatId, messageId, text }: SendMessageInputType,
  ): Promise<MessageDtoType> {
    const message = await this.transaction(async ({ chats, messages, outbox, students }) => {
      const chat = await openMemberChat(chats, students, { chatId, userId: workspace.userId, lock: true });
      if (!chat) {
        throw ChatErrors.notFound();
      }
      if (!(await canWrite(students, { chat, userId: workspace.userId }))) {
        throw ChatErrors.readOnly();
      }

      await messages.insertOnce({ id: messageId, chatId, authorId: actor.userId, text });
      const saved = await messages.findById(messageId);
      if (saved?.chatId !== chatId || saved.authorId !== actor.userId) {
        throw ChatErrors.messageIdTaken();
      }
      await outbox.rescheduleSweep();
      return saved;
    });

    await this.notifier.notifyMembers(chatId);
    return toMessageDto(message, { workspace, author: actor });
  }
}
