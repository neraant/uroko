import type { MarkChatReadInputType } from "@workspace/contract/chat/chat.schema";
import { isOwnWorkspace } from "@workspace/contract/shared/scope.permission";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { openMemberChat, readMessageWindow } from "#src/module/chat/application/chat.access";
import type { ChatNotifier } from "#src/module/chat/application/chat.notifier";
import type { ChatAccessType, ChatRepositoryType } from "#src/module/chat/application/port/chat.port";
import { ChatErrors } from "#src/module/chat/domain/chat.error";

export class MarkChatReadUseCase {
  constructor(
    private readonly chats: ChatRepositoryType,
    private readonly directory: ChatAccessType,
    private readonly notifier: ChatNotifier,
  ) {}

  async execute(scope: ScopeType, { id: chatId, position }: MarkChatReadInputType): Promise<void> {
    const { userId } = scope.workspace;
    const chat = await openMemberChat(this.chats, this.directory, { chatId, userId });
    if (!chat) {
      throw ChatErrors.notFound();
    }
    const window = await readMessageWindow(this.chats, this.directory, { chat, userId });
    if (isOwnWorkspace(scope) && (await this.chats.markRead({ chatId, userId, position, ...window }))) {
      await this.notifier.notifyMembers(chatId);
    }
  }
}
