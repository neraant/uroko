import type { ReviewQueuePageType } from "@workspace/contract/homework/homework.schema";
import type { PaginationInputType } from "@workspace/contract/shared/pagination.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  HomeworkModulesPortType,
  HomeworkRepositoryType,
} from "#src/module/homework/application/port/homework.port";
import { isLate } from "#src/module/homework/domain/homework.entity";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListToReviewUseCase {
  constructor(
    private readonly homework: HomeworkRepositoryType,
    private readonly getModules: () => HomeworkModulesPortType,
  ) {}

  async execute({ workspace }: ScopeType, { cursor, limit }: PaginationInputType): Promise<ReviewQueuePageType> {
    const given = await this.homework.listToReview({
      tutorId: workspace.userId,
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    const { items, nextCursor } = toPage(
      given.map(({ homework, work }) => ({
        id: work.id,
        createdAt: work.submittedAt ?? work.createdAt,
        homework,
        work,
      })),
      limit,
    );

    const studentIds = [...new Set(items.map(({ work }) => work.studentId))];
    const students = await this.getModules().students.listOfTutor(workspace.userId, studentIds);
    const names = new Map(students.map(({ id, name }) => [id, name]));
    return {
      items: items.map(({ id, createdAt, homework, work }) => ({
        id,
        homework: { id: homework.id, title: homework.title },
        studentName: names.get(work.studentId) ?? "",
        submittedAt: createdAt,
        isLate: isLate(work, homework.dueAt),
        isReviewStarted: work.isReviewStarted,
      })),
      nextCursor,
    };
  }
}
