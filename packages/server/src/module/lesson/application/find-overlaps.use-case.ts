import type { FindOverlapsInputType, OverlapDtoType } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { LessonRepositoryType } from "#src/module/lesson/application/port/lesson.port";
import { getEndsAt } from "#src/module/lesson/domain/lesson.entity";

export class FindOverlapsUseCase {
  constructor(private readonly lessons: Pick<LessonRepositoryType, "findOverlaps">) {}

  async execute(
    { workspace }: ScopeType,
    { startsAt, durationMinutes }: FindOverlapsInputType,
  ): Promise<OverlapDtoType[]> {
    return this.lessons.findOverlaps(workspace.userId, { startsAt, endsAt: getEndsAt(startsAt, durationMinutes) });
  }
}
