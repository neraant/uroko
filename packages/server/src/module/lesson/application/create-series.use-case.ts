import { randomUUID } from "node:crypto";
import { type CreateSeriesInputType, RepeatEnd } from "@workspace/contract/lesson/lesson-series.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { SeriesTransactionType } from "#src/module/lesson/application/port/lesson-series.port";
import { createSeries } from "#src/module/lesson/domain/lesson-series.entity";
import { LessonSeriesErrors } from "#src/module/lesson/domain/lesson-series.error";

export class CreateSeriesUseCase {
  constructor(private readonly transaction: SeriesTransactionType) {}

  async execute({ actor, workspace }: ScopeType, input: CreateSeriesInputType): Promise<{ firstLessonId: string }> {
    const { audience: chosen, startDate, isoWeekdays, intervalWeeks, end, ...template } = input;
    const ref =
      "studentId" in chosen
        ? { studentId: chosen.studentId, groupId: null }
        : { studentId: null, groupId: chosen.groupId };

    return this.transaction(async ({ series: repository, findAudience, publish, outbox }) => {
      const audience = await findAudience(workspace.userId, ref);
      if (!audience) throw LessonSeriesErrors.audienceNotFound();

      const { series, lessons, firstLessonId } = createSeries({
        series: {
          ...template,
          id: randomUUID(),
          tutorId: workspace.userId,
          audience: ref,
          recurrence: {
            startDate,
            isoWeekdays: [...new Set(isoWeekdays)],
            intervalWeeks,
            endDate: end.kind === RepeatEnd.Date ? end.date : null,
            occurrenceCount: end.kind === RepeatEnd.Count ? end.count : null,
          },
        },
        audience,
        now: new Date(),
        createId: randomUUID,
      });
      await repository.save(series);
      await repository.saveLessons(lessons);
      for (const { id } of lessons) {
        await publish({ type: "lesson.changed", actorId: actor.userId, lessonId: id });
      }
      await outbox.rescheduleSweep();
      return { firstLessonId };
    });
  }
}
