import { type CancelLessonInputType, ChangeScope } from "@workspace/contract/lesson/lesson-series.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { notifyCancelled } from "#src/module/lesson/application/notify-participants";
import type {
  LessonSeriesRepositoryType,
  SeriesTransactionType,
} from "#src/module/lesson/application/port/lesson-series.port";
import { lockScheduledLesson } from "#src/module/lesson/application/scheduled-lesson.query";
import { lockSeriesWithLaterSplits } from "#src/module/lesson/application/series-part.query";
import { type EditableLessonType, endSeries, isUpcoming } from "#src/module/lesson/domain/lesson-series.entity";
import { LessonSeriesErrors } from "#src/module/lesson/domain/lesson-series.error";

export class CancelLessonUseCase {
  constructor(private readonly transaction: SeriesTransactionType) {}

  async execute(
    { actor, workspace }: ScopeType,
    { id, scope, reason, isCharged }: CancelLessonInputType,
  ): Promise<void> {
    await this.transaction(async (context) => {
      const { series: repository, publish, outbox } = context;
      const now = new Date();
      const lessons =
        scope === ChangeScope.Lesson
          ? [await lockScheduledLesson(repository, workspace.userId, id)]
          : await this.endSeries(repository, { tutorId: workspace.userId, lessonId: id, scope, now });

      await repository.cancelLessons(
        lessons.map((lesson) => lesson.id),
        { reason: reason || null, isCharged },
      );
      for (const lesson of lessons) {
        await publish({ type: "lesson.cancelled", actorId: actor.userId, lessonId: lesson.id });
      }
      await outbox.rescheduleSweep();
      await notifyCancelled(context, { tutor: workspace, lessons, reason, now });
    });
  }

  private async endSeries(
    repository: LessonSeriesRepositoryType,
    chosen: Parameters<typeof lockSeriesWithLaterSplits>[1],
  ): Promise<EditableLessonType[]> {
    const parts = await lockSeriesWithLaterSplits(repository, chosen);
    const lessons = parts.flatMap((part) =>
      part.lessons.filter((lesson) => isUpcoming(lesson, chosen.now) && lesson.seriesDate >= part.fromDate),
    );
    if (lessons.length === 0) throw LessonSeriesErrors.nothingToChange();

    for (const { series, fromDate } of parts) {
      await repository.save(endSeries(series, fromDate));
    }
    return lessons;
  }
}
