import type { MessageDtoType, SendMessageInputType } from "@workspace/contract/chat/chat.schema";
import { findLinks } from "@workspace/contract/chat/message.links";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { canWrite, openMemberChat } from "#src/module/chat/application/chat.access";
import type { ChatNotifier } from "#src/module/chat/application/chat.notifier";
import { toMessageDto } from "#src/module/chat/application/mapper/message.mapper";
import type { ChatTransactionType } from "#src/module/chat/application/port/chat.port";
import { ChatErrors } from "#src/module/chat/domain/chat.error";
import { FileTarget } from "#src/shared/file/file.port";

export class SendMessageUseCase {
  constructor(
    private readonly transaction: ChatTransactionType,
    private readonly notifier: ChatNotifier,
  ) {}

  async execute(
    scope: ScopeType,
    { id: chatId, messageId, text, fileIds }: SendMessageInputType,
  ): Promise<MessageDtoType> {
    const { actor, workspace } = scope;
    const sent = await this.transaction(async ({ chats, messages, files, outbox, students }) => {
      const chat = await openMemberChat(chats, students, { chatId, userId: workspace.userId, lock: true });
      if (!chat) {
        throw ChatErrors.notFound();
      }
      if (!(await canWrite(students, { chat, userId: workspace.userId }))) {
        throw ChatErrors.readOnly();
      }

      const isNew = await messages.insertIfNew({ id: messageId, chatId, authorId: actor.userId, text });
      const saved = await messages.findById(messageId);
      if (saved?.chatId !== chatId || saved.authorId !== actor.userId) {
        throw ChatErrors.messageIdTaken();
      }
      if (isNew) {
        await messages.addLinks(messageId, findLinks(text));
        await files.replaceFiles(scope, {
          target: { type: FileTarget.Message, id: messageId },
          spaceOwnerId: chat.tutorId,
          fileIds,
        });
        await outbox.rescheduleSweep();
      }
      const attached = await files.listFiles(FileTarget.Message, [messageId]);
      return { message: saved, files: attached.get(messageId) ?? [] };
    });

    await this.notifier.notifyMembers(chatId);
    return toMessageDto(sent.message, { workspace, author: actor, files: sent.files });
  }
}
