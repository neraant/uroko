import type { MoveLessonInputType } from "@workspace/contract/lesson/lesson.schema";
import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { LessonTransactionType } from "#src/module/lesson/application/port/lesson.port";
import { getEndsAt } from "#src/module/lesson/domain/lesson.entity";
import { LessonErrors } from "#src/module/lesson/domain/lesson.error";

export class MoveLessonUseCase {
  constructor(private readonly transaction: LessonTransactionType) {}

  async execute(
    { actor, workspace }: ScopeType,
    { id, startsAt, durationMinutes }: MoveLessonInputType,
  ): Promise<void> {
    await this.transaction(async ({ lessons, publish, completeIfEnded, outbox }) => {
      const lesson = await lessons.findForUpdate(id);
      if (!lesson || lesson.tutorId !== workspace.userId) {
        throw LessonErrors.notFound();
      }
      if (lesson.status !== LessonStatus.Scheduled) {
        throw LessonErrors.notScheduled();
      }
      await lessons.updateTime(id, startsAt, getEndsAt(startsAt, durationMinutes));
      await publish({ type: "lesson.changed", actorId: actor.userId, lessonId: id });
      await completeIfEnded([id], actor.userId);
      await outbox.rescheduleSweep();
    });
  }
}
