import type { HomeworkPageType, ListHomeworkInputType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toHomeworkListItems } from "#src/module/homework/application/mapper/homework.mapper";
import type {
  HomeworkModulesPortType,
  HomeworkRepositoryType,
} from "#src/module/homework/application/port/homework.port";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListHomeworkUseCase {
  constructor(
    private readonly homework: HomeworkRepositoryType,
    private readonly getModules: () => HomeworkModulesPortType,
  ) {}

  async execute(
    { workspace }: ScopeType,
    { cursor, limit, ...filter }: ListHomeworkInputType,
  ): Promise<HomeworkPageType> {
    const rows = await this.homework.list({
      ...filter,
      tutorId: workspace.userId,
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    const { items, nextCursor } = toPage(rows, limit);
    const reader = { homework: this.homework, modules: this.getModules() };
    return { items: await toHomeworkListItems(reader, workspace.userId, items), nextCursor };
  }
}
