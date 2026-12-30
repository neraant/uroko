import type { MarkAttendanceInputType } from "@workspace/contract/lesson/lesson-outcome.schema";
import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { lockOwnLesson } from "#src/module/lesson/application/lock-own-lesson";
import type { LessonOutcomeTransactionType } from "#src/module/lesson/application/port/lesson-outcome.port";
import { LessonErrors } from "#src/module/lesson/domain/lesson.error";

export class MarkAttendanceUseCase {
  constructor(private readonly transaction: LessonOutcomeTransactionType) {}

  async execute({ actor, workspace }: ScopeType, attendance: MarkAttendanceInputType): Promise<void> {
    await this.transaction(async ({ lessons, publish }) => {
      const { status } = await lockOwnLesson(lessons, workspace.userId, attendance.id);
      if (status !== LessonStatus.Completed) {
        throw LessonErrors.notCompleted();
      }
      if ((await lessons.saveAttendance(attendance)) === "not_participant") {
        throw LessonErrors.notFound();
      }
      await publish({ type: "lesson.corrected", actorId: actor.userId, lessonId: attendance.id });
    });
  }
}
