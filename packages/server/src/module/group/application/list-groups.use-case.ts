import type { GroupPageType } from "@workspace/contract/group/group.schema";
import type { PaginationInputType } from "@workspace/contract/shared/pagination.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GroupRepositoryType } from "#src/module/group/application/port/group.port";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListGroupsUseCase {
  constructor(private readonly groups: GroupRepositoryType) {}

  async execute({ workspace }: ScopeType, { cursor, limit }: PaginationInputType): Promise<GroupPageType> {
    const rows = await this.groups.listByTutor({
      tutorId: workspace.userId,
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    return toPage(rows, limit);
  }
}
