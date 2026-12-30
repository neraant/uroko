import { type ChangeLessonInputType, ChangeScope } from "@workspace/contract/lesson/lesson-series.schema";
import type { LessonSeriesRepositoryType } from "#src/module/lesson/application/port/lesson-series.port";
import {
  isUpcoming,
  type LessonSeriesType,
  type SeriesLessonType,
} from "#src/module/lesson/domain/lesson-series.entity";
import { LessonSeriesErrors } from "#src/module/lesson/domain/lesson-series.error";

type SeriesPartType = { series: LessonSeriesType; lessons: SeriesLessonType[]; fromDate: string };

export type ChosenPartType = {
  tutorId: string;
  lessonId: string;
  scope: Exclude<ChangeLessonInputType["scope"], typeof ChangeScope.Lesson>;
  now: Date;
};

export async function lockSeriesWithLaterSplits(
  repository: LessonSeriesRepositoryType,
  { tutorId, lessonId, scope, now }: ChosenPartType,
): Promise<[SeriesPartType, ...SeriesPartType[]]> {
  const { series, chosenDate } = await lockSeriesOfLesson(repository, tutorId, lessonId);
  if (series.audience.groupId !== null) {
    await repository.lockGroup(series.audience.groupId);
  }

  const lessons = await repository.listLessonsForUpdate(series.id);
  const upcomingDates = lessons
    .filter((lesson) => isUpcoming(lesson, now))
    .map(({ seriesDate }) => seriesDate)
    .filter((date) => scope === ChangeScope.Series || date >= chosenDate)
    .toSorted();
  const following = await repository.listFollowing(series, chosenDate);
  if (upcomingDates.length === 0 && following.length === 0) throw LessonSeriesErrors.nothingToChange();

  const parts: [SeriesPartType, ...SeriesPartType[]] = [{ series, lessons, fromDate: upcomingDates[0] ?? chosenDate }];
  for (const { id } of following.toSorted((a, b) => (a.id < b.id ? -1 : 1))) {
    const locked = await repository.findForUpdate(id);
    if (locked) {
      parts.push({
        series: locked,
        lessons: await repository.listLessonsForUpdate(id),
        fromDate: locked.recurrence.startDate,
      });
    }
  }
  return parts;
}

async function lockSeriesOfLesson(
  repository: LessonSeriesRepositoryType,
  tutorId: string,
  lessonId: string,
): Promise<{ series: LessonSeriesType; chosenDate: string }> {
  const found = await repository.findLesson(tutorId, lessonId);
  if (!found) throw LessonSeriesErrors.notFound();
  if (found.seriesId === null) throw LessonSeriesErrors.nothingToChange();

  const series = await repository.findForUpdate(found.seriesId);
  const current = await repository.findLesson(tutorId, lessonId);
  return series && current?.seriesId === series.id && current.seriesDate !== null
    ? { series, chosenDate: current.seriesDate }
    : lockSeriesOfLesson(repository, tutorId, lessonId);
}
