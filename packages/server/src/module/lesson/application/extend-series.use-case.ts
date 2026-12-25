import { randomUUID } from "node:crypto";
import type {
  LessonSeriesRepositoryType,
  SeriesTransactionType,
} from "#src/module/lesson/application/port/lesson-series.port";
import { extendSeries } from "#src/module/lesson/domain/lesson-series.entity";
import { getGenerationHorizon } from "#src/module/lesson/domain/lesson-series.recurrence";
import type { LoggerType } from "#src/shared/log/app.logger";

export class ExtendSeriesUseCase {
  constructor(
    private readonly transaction: SeriesTransactionType,
    private readonly series: Pick<LessonSeriesRepositoryType, "findIdsToExtend">,
    private readonly logger: Pick<LoggerType, "error">,
  ) {}

  async execute(now: Date): Promise<void> {
    for (const seriesId of await this.series.findIdsToExtend(getGenerationHorizon(now, "UTC"))) {
      try {
        await this.extend(seriesId, now);
      } catch (err) {
        this.logger.error({ err, seriesId }, "series not extended");
      }
    }
  }

  private async extend(id: string, now: Date): Promise<void> {
    await this.transaction(async ({ series: repository, findAudience, publish, outbox }) => {
      const series = await repository.findForUpdate(id);
      const audience = series && (await findAudience(series.tutorId, series.audience));
      if (!audience || (audience.groupId !== null && audience.members.length === 0)) return;

      const extended = extendSeries({ series, audience, now, createId: randomUUID });
      await repository.save(extended.series);
      await repository.saveLessons(extended.lessons);
      for (const lesson of extended.lessons) {
        await publish({ type: "lesson.changed", actorId: null, lessonId: lesson.id });
      }
      if (extended.lessons.length > 0) await outbox.rescheduleSweep();
    });
  }
}
