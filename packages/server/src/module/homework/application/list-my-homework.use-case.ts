import type { GivenHomeworkPageType } from "@workspace/contract/homework/homework.schema";
import type { PaginationInputType } from "@workspace/contract/shared/pagination.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toGivenListItem } from "#src/module/homework/application/mapper/given-homework.mapper";
import type {
  HomeworkModulesPortType,
  HomeworkRepositoryType,
} from "#src/module/homework/application/port/homework.port";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListMyHomeworkUseCase {
  constructor(
    private readonly homework: HomeworkRepositoryType,
    private readonly getModules: () => HomeworkModulesPortType,
  ) {}

  async execute({ workspace }: ScopeType, { cursor, limit }: PaginationInputType): Promise<GivenHomeworkPageType> {
    const { students, tutors } = this.getModules();
    const cards = await students.listOfUser(workspace.userId);
    const given = await this.homework.listGiven({
      studentIds: cards.map(({ id }) => id),
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    const { items, nextCursor } = toPage(
      given.map((item) => ({ ...item, id: item.homework.id, createdAt: item.homework.createdAt })),
      limit,
    );

    const tutorIds = [...new Set(items.map(({ homework }) => homework.tutorId))];
    const names = new Map(
      await Promise.all(tutorIds.map(async (id) => [id, (await tutors.findWorkspace(id))?.name ?? ""] as const)),
    );
    return {
      items: items.map((item) => toGivenListItem(item, names.get(item.homework.tutorId) ?? "")),
      nextCursor,
    };
  }
}
