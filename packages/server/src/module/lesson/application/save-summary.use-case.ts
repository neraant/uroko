import type { SaveLessonSummaryInputType } from "@workspace/contract/lesson/lesson-outcome.schema";
import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { lockOwnLesson } from "#src/module/lesson/application/lock-own-lesson";
import type { LessonOutcomeTransactionType } from "#src/module/lesson/application/port/lesson-outcome.port";
import { LessonErrors } from "#src/module/lesson/domain/lesson.error";

export class SaveSummaryUseCase {
  constructor(private readonly transaction: LessonOutcomeTransactionType) {}

  async execute({ workspace }: ScopeType, { id, summary }: SaveLessonSummaryInputType): Promise<void> {
    await this.transaction(async ({ lessons }) => {
      const { status } = await lockOwnLesson(lessons, workspace.userId, id);
      if (status !== LessonStatus.Completed) {
        throw LessonErrors.notCompleted();
      }
      await lessons.saveSummary(id, summary || null);
    });
  }
}
