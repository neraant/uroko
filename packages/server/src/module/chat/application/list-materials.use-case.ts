import type { ListMessagesInputType, MaterialsPageType } from "@workspace/contract/chat/chat.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toMaterialsDto } from "#src/module/chat/application/mapper/message.mapper";
import { type MessagePageDepsType, readMessagePage } from "#src/module/chat/application/message-page.reader";

export class ListMaterialsUseCase {
  constructor(private readonly deps: MessagePageDepsType) {}

  async execute(scope: ScopeType, input: ListMessagesInputType): Promise<MaterialsPageType> {
    const { rows, nextBefore } = await readMessagePage(this.deps, scope, { ...input, hasMaterials: true });
    const links = await this.deps.messages.listLinks(rows.map(({ message }) => message.id));
    return {
      items: rows.map(({ message, ...row }) =>
        toMaterialsDto(message, { workspace: scope.workspace, links: links.get(message.id) ?? [], ...row }),
      ),
      nextBefore,
    };
  }
}
