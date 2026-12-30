import { randomUUID } from "node:crypto";
import { LessonAudienceQuery } from "#src/module/lesson/application/lesson-audience.query";
import type { LessonChangeType } from "#src/module/lesson/application/notify-participants";
import type { SeriesContextType } from "#src/module/lesson/application/port/lesson-series.port";
import { type ChosenPartType, lockSeriesWithLaterSplits } from "#src/module/lesson/application/series-part.query";
import {
  changeSeries,
  isUpcoming,
  type LessonSeriesType,
  type SeriesTemplateType,
} from "#src/module/lesson/domain/lesson-series.entity";

type ChangeSeriesPartsType = ChosenPartType & {
  getChanges: (series: LessonSeriesType) => Partial<SeriesTemplateType>;
};

export async function changeSeriesParts(
  { series: repository, people }: Pick<SeriesContextType, "series" | "people">,
  { getChanges, ...chosen }: ChangeSeriesPartsType,
): Promise<LessonChangeType[]> {
  const { tutorId, now } = chosen;
  const parts = await lockSeriesWithLaterSplits(repository, chosen);
  const { audience } = await new LessonAudienceQuery(people).load(tutorId, parts[0].series.audience);

  const saved: LessonChangeType[] = [];
  for (const part of parts) {
    const changes = getChanges(part.series);
    const { ended, current, lessons } = changeSeries({ ...part, audience, changes, now, createId: randomUUID });
    if (ended) await repository.save(ended);
    await repository.save(current);
    await repository.saveLessons(lessons);

    const upcoming = new Map(part.lessons.filter((lesson) => isUpcoming(lesson, now)).map((old) => [old.id, old]));
    for (const lesson of lessons) {
      const previous = upcoming.get(lesson.id);
      if (previous) saved.push({ lesson, previous });
    }
  }
  return saved;
}
