import type { HomeworkPageType, ListHomeworkInputType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { HomeworkRepositoryType } from "#src/module/homework/application/port/homework.port";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListHomeworkUseCase {
  constructor(private readonly homework: HomeworkRepositoryType) {}

  async execute({ workspace }: ScopeType, { view, cursor, limit }: ListHomeworkInputType): Promise<HomeworkPageType> {
    const rows = await this.homework.list({
      tutorId: workspace.userId,
      view,
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    return toPage(rows, limit);
  }
}
