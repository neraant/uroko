import type { FindOverlapsInputType, OverlapDtoType } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { LessonTitleQuery } from "#src/module/lesson/application/lesson-title.query";
import type { LessonRepositoryType } from "#src/module/lesson/application/port/lesson.port";
import { getEndsAt } from "#src/module/lesson/domain/lesson.entity";

export class FindOverlapsUseCase {
  constructor(
    private readonly lessons: Pick<LessonRepositoryType, "findOverlaps">,
    private readonly titles: LessonTitleQuery,
  ) {}

  async execute(
    { workspace }: ScopeType,
    { startsAt, durationMinutes }: FindOverlapsInputType,
  ): Promise<OverlapDtoType[]> {
    const range = { startsAt, endsAt: getEndsAt(startsAt, durationMinutes) };
    const overlaps = await this.lessons.findOverlaps(workspace.userId, range);
    const getTitle = await this.titles.forTutor(
      workspace.userId,
      overlaps.filter((overlap) => overlap.kind === "lesson"),
    );
    return overlaps.map((overlap) =>
      overlap.kind === "lesson"
        ? {
            kind: overlap.kind,
            id: overlap.id,
            title: getTitle(overlap),
            startsAt: overlap.startsAt,
            endsAt: overlap.endsAt,
          }
        : overlap,
    );
  }
}
