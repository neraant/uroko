import type { MarkChatReadInputType } from "@workspace/contract/chat/chat.schema";
import { isOwnWorkspace } from "@workspace/contract/shared/scope.permission";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ChatNotifier } from "#src/module/chat/application/chat.notifier";
import type { ChatRepositoryType } from "#src/module/chat/application/port/chat.port";
import { ChatErrors } from "#src/module/chat/domain/chat.error";

export class MarkChatReadUseCase {
  constructor(
    private readonly chats: ChatRepositoryType,
    private readonly notifier: ChatNotifier,
  ) {}

  async execute(scope: ScopeType, { id: chatId, position }: MarkChatReadInputType): Promise<void> {
    const { userId } = scope.workspace;
    if (!(await this.chats.findForMember(chatId, userId))) {
      throw ChatErrors.notFound();
    }
    if (isOwnWorkspace(scope) && (await this.chats.markRead({ chatId, userId, position }))) {
      await this.notifier.notifyMembers(chatId);
    }
  }
}
