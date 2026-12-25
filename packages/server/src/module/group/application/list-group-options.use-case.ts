import type { GroupOptionDtoType } from "@workspace/contract/group/group-option.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GroupDetailsRepositoryType } from "#src/module/group/application/port/group-details.port";

export class ListGroupOptionsUseCase {
  constructor(private readonly groups: Pick<GroupDetailsRepositoryType, "listOptions">) {}

  async execute({ workspace }: ScopeType): Promise<GroupOptionDtoType[]> {
    return this.groups.listOptions(workspace.userId);
  }
}
