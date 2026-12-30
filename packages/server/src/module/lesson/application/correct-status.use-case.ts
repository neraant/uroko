import type { CorrectLessonStatusInputType } from "@workspace/contract/lesson/lesson-outcome.schema";
import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { lockOwnLesson } from "#src/module/lesson/application/lock-own-lesson";
import type { LessonOutcomeTransactionType } from "#src/module/lesson/application/port/lesson-outcome.port";
import { LessonErrors } from "#src/module/lesson/domain/lesson.error";

export class CorrectStatusUseCase {
  constructor(private readonly transaction: LessonOutcomeTransactionType) {}

  async execute({ actor, workspace }: ScopeType, { id, status }: CorrectLessonStatusInputType): Promise<void> {
    await this.transaction(async ({ lessons, publish }) => {
      const lesson = await lockOwnLesson(lessons, workspace.userId, id);
      if (lesson.endsAt > new Date()) {
        throw LessonErrors.notEnded();
      }
      if (lesson.status === status) {
        return;
      }

      await lessons.saveStatus(id, status);
      await lessons.chargeEveryone(id, status === LessonStatus.Completed);
      await publish({ type: "lesson.corrected", actorId: actor.userId, lessonId: id });
    });
  }
}
