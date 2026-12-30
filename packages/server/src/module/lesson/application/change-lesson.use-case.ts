import { randomUUID } from "node:crypto";
import { type ChangeLessonInputType, ChangeScope } from "@workspace/contract/lesson/lesson-series.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { LessonAudienceQuery } from "#src/module/lesson/application/lesson-audience.query";
import type {
  LessonSeriesRepositoryType,
  SeriesContextType,
  SeriesTransactionType,
} from "#src/module/lesson/application/port/lesson-series.port";
import {
  type AudienceRefType,
  changeLesson,
  changeSeries,
  type EditableLessonType,
  isUpcoming,
  type LessonSeriesType,
} from "#src/module/lesson/domain/lesson-series.entity";
import { LessonSeriesErrors } from "#src/module/lesson/domain/lesson-series.error";

export class ChangeLessonUseCase {
  constructor(private readonly transaction: SeriesTransactionType) {}

  async execute({ actor, workspace }: ScopeType, input: ChangeLessonInputType): Promise<void> {
    await this.transaction(async (context) => {
      const now = new Date();
      const changed =
        input.scope === ChangeScope.Lesson
          ? await this.changeOne(context, workspace.userId, input, now)
          : await this.changeMany(context, workspace.userId, input, now);

      for (const { id } of changed) {
        await context.publish({ type: "lesson.changed", actorId: actor.userId, lessonId: id });
      }
      await context.completeIfEnded(
        changed.map(({ id }) => id),
        actor.userId,
      );
      await context.outbox.rescheduleSweep();
    });
  }

  private async changeOne(
    { series: repository, people }: SeriesContextType,
    tutorId: string,
    { id, changes }: ChangeLessonInputType,
    now: Date,
  ): Promise<EditableLessonType[]> {
    const lesson = await repository.findLessonForUpdate(id);
    if (lesson?.tutorId !== tutorId) throw LessonSeriesErrors.notFound();
    if (!isUpcoming(lesson, now)) throw LessonSeriesErrors.nothingToChange();
    if (lesson.groupId !== null) {
      await repository.lockGroup(lesson.groupId);
    }

    const { audience } = await new LessonAudienceQuery(people).load(tutorId, toAudienceRef(lesson));
    const { startTime: _startTime, price, ...rest } = changes;
    const changed = changeLesson(lesson, { ...rest, ...(price && { price }) }, audience);
    await repository.saveLessons([changed]);
    return [changed];
  }

  private async changeMany(
    { series: repository, people }: SeriesContextType,
    tutorId: string,
    { id, scope, changes }: ChangeLessonInputType,
    now: Date,
  ): Promise<EditableLessonType[]> {
    const { series, chosenDate } = await lockSeriesOfLesson(repository, tutorId, id);
    if (series.audience.groupId !== null) {
      await repository.lockGroup(series.audience.groupId);
    }
    const { audience } = await new LessonAudienceQuery(people).load(tutorId, series.audience);

    const lessons = await repository.listLessonsForUpdate(series.id);
    const upcoming = lessons
      .filter((lesson) => isUpcoming(lesson, now))
      .filter(({ seriesDate }) => scope === ChangeScope.Series || seriesDate >= chosenDate);
    const following = await repository.listFollowing(series, chosenDate);
    if (upcoming.length === 0 && following.length === 0) throw LessonSeriesErrors.nothingToChange();

    const fromDate =
      upcoming.length === 0
        ? chosenDate
        : upcoming.map(({ seriesDate }) => seriesDate).reduce((a, b) => (a < b ? a : b));
    const changed = await applySeriesChange(repository, series, lessons, audience, fromDate, changes, now);
    for (const descendant of following.toSorted((a, b) => (a.id < b.id ? -1 : 1))) {
      const locked = await repository.findForUpdate(descendant.id);
      if (!locked) continue;
      const descendantLessons = await repository.listLessonsForUpdate(locked.id);
      changed.push(
        ...(await applySeriesChange(
          repository,
          locked,
          descendantLessons,
          audience,
          locked.recurrence.startDate,
          changes,
          now,
        )),
      );
    }
    return changed;
  }
}

async function applySeriesChange(
  repository: LessonSeriesRepositoryType,
  series: LessonSeriesType,
  lessons: Awaited<ReturnType<LessonSeriesRepositoryType["listLessonsForUpdate"]>>,
  audience: Awaited<ReturnType<LessonAudienceQuery["load"]>>["audience"],
  fromDate: string,
  changes: ChangeLessonInputType["changes"],
  now: Date,
): Promise<EditableLessonType[]> {
  const result = changeSeries({ series, lessons, audience, fromDate, changes, now, createId: randomUUID });
  if (result.ended) await repository.save(result.ended);
  await repository.save(result.current);
  await repository.saveLessons(result.lessons);
  return result.lessons.filter((lesson) => isUpcoming(lesson, now));
}

const toAudienceRef = ({ studentId, groupId }: EditableLessonType): AudienceRefType =>
  studentId === null ? { studentId, groupId: groupId ?? "" } : { studentId, groupId: null };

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
