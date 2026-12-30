import type { ListMessagesInputType, MessagePageType } from "@workspace/contract/chat/chat.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toMessageDto } from "#src/module/chat/application/mapper/message.mapper";
import { type MessagePageDepsType, readMessagePage } from "#src/module/chat/application/message-page.reader";

export class ListMessagesUseCase {
  constructor(private readonly deps: MessagePageDepsType) {}

  async execute(scope: ScopeType, input: ListMessagesInputType): Promise<MessagePageType> {
    const { rows, nextBefore } = await readMessagePage(this.deps, scope, input);
    return {
      items: rows.map(({ message, ...row }) => toMessageDto(message, { workspace: scope.workspace, ...row })),
      nextBefore,
    };
  }
}
