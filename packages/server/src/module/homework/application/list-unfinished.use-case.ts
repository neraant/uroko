import type { UnfinishedHomeworkPageType } from "@workspace/contract/homework/homework.schema";
import type { PaginationInputType } from "@workspace/contract/shared/pagination.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toGivenListItem } from "#src/module/homework/application/mapper/given-homework.mapper";
import {
  type HomeworkModulesPortType,
  type HomeworkRepositoryType,
  LAST_DUE_DATE,
} from "#src/module/homework/application/port/homework.port";
import { readTutorNames } from "#src/module/homework/application/read-tutor-names";
import { canSubmitThemselves, isOverdue } from "#src/module/homework/domain/homework.entity";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListUnfinishedUseCase {
  constructor(
    private readonly homework: HomeworkRepositoryType,
    private readonly getModules: () => HomeworkModulesPortType,
  ) {}

  async execute({ workspace }: ScopeType, { cursor, limit }: PaginationInputType): Promise<UnfinishedHomeworkPageType> {
    const { students, tutors } = this.getModules();
    const cards = await students.listOfUser(workspace.userId);
    const given = await this.homework.listUnfinished({
      studentIds: cards.filter(canSubmitThemselves).map(({ id }) => id),
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    const { items, nextCursor } = toPage(
      given.map((item) => ({ ...item, id: item.homework.id, createdAt: item.homework.dueAt ?? LAST_DUE_DATE })),
      limit,
    );

    const names = await readTutorNames(tutors, items);
    const now = new Date();
    return {
      items: items.map((item) => ({
        ...toGivenListItem(item, names.get(item.homework.tutorId) ?? ""),
        isOverdue: isOverdue(item.work, item.homework.dueAt, now),
      })),
      nextCursor,
    };
  }
}
