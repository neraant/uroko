import { ChangeScope, type MoveLessonInputType } from "@workspace/contract/lesson/lesson-series.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { changeSeriesParts } from "#src/module/lesson/application/change-series-parts";
import { type LessonChangeType, notifyRescheduled } from "#src/module/lesson/application/notify-participants";
import type {
  LessonSeriesRepositoryType,
  SeriesTransactionType,
} from "#src/module/lesson/application/port/lesson-series.port";
import { lockScheduledLesson } from "#src/module/lesson/application/scheduled-lesson.query";
import { getStartTime } from "#src/module/lesson/domain/lesson-series.recurrence";
import { getEndsAt } from "#src/module/lesson/domain/lesson.entity";

export class MoveLessonUseCase {
  constructor(private readonly transaction: SeriesTransactionType) {}

  async execute({ actor, workspace }: ScopeType, input: MoveLessonInputType): Promise<void> {
    await this.transaction(async (context) => {
      const { id, scope, startsAt, durationMinutes, reason } = input;
      const now = new Date();
      const changes =
        scope === ChangeScope.Lesson
          ? [await this.moveOne(context.series, workspace.userId, input)]
          : await changeSeriesParts(context, {
              tutorId: workspace.userId,
              lessonId: id,
              scope,
              now,
              getChanges: ({ timeZone }) => ({ startTime: getStartTime(startsAt, timeZone), durationMinutes }),
            });

      for (const { lesson } of changes) {
        await context.publish({ type: "lesson.changed", actorId: actor.userId, lessonId: lesson.id });
      }
      await context.completeIfEnded(
        changes.map(({ lesson }) => lesson.id),
        actor.userId,
      );
      await context.outbox.rescheduleSweep();
      await notifyRescheduled(context, { tutor: workspace, changes, reason, now });
    });
  }

  private async moveOne(
    repository: LessonSeriesRepositoryType,
    tutorId: string,
    { id, startsAt, durationMinutes }: MoveLessonInputType,
  ): Promise<LessonChangeType> {
    const previous = await lockScheduledLesson(repository, tutorId, id);
    const lesson = { ...previous, startsAt, endsAt: getEndsAt(startsAt, durationMinutes) };
    await repository.saveLessons([lesson]);
    return { lesson, previous };
  }
}
