import { randomUUID } from "node:crypto";
import { type CreateSeriesInputType, RepeatEnd } from "@workspace/contract/lesson/lesson-series.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { Temporal } from "temporal-polyfill";
import { LessonAudienceQuery } from "#src/module/lesson/application/lesson-audience.query";
import type { SeriesTransactionType } from "#src/module/lesson/application/port/lesson-series.port";
import { createSeries } from "#src/module/lesson/domain/lesson-series.entity";
import { listOccurrenceDates, toOccurrenceStart } from "#src/module/lesson/domain/lesson-series.recurrence";
import { getEndsAt } from "#src/module/lesson/domain/lesson.entity";

export class CreateSeriesUseCase {
  constructor(
    private readonly transaction: SeriesTransactionType,
    private readonly findTutorTimeZone: (tutorId: string) => Promise<string | null>,
  ) {}

  async execute({ actor, workspace }: ScopeType, input: CreateSeriesInputType): Promise<{ id: string }> {
    const { audience: chosen, startDate, isoWeekdays, intervalWeeks, end, price, timeZone, ...template } = input;
    const tutorTimeZone = (await this.findTutorTimeZone(workspace.userId)) ?? timeZone;
    const ref =
      "studentId" in chosen
        ? { studentId: chosen.studentId, groupId: null }
        : { studentId: null, groupId: chosen.groupId };

    return this.transaction(async ({ series: repository, people, notifyCreated, publish, completeIfEnded, outbox }) => {
      if (ref.groupId !== null) {
        await repository.lockGroup(ref.groupId);
      }
      const loaded = await new LessonAudienceQuery(people).load(workspace.userId, ref);
      const uniqueWeekdays = [...new Set(isoWeekdays)];
      const recurrence = {
        startDate,
        isoWeekdays: uniqueWeekdays,
        intervalWeeks,
        endDate: end.kind === RepeatEnd.Date ? end.date : null,
        occurrenceCount: end.kind === RepeatEnd.Count ? end.count : null,
      };
      const { series, lessons, firstLessonId } = createSeries({
        series: {
          ...template,
          id: randomUUID(),
          tutorId: workspace.userId,
          audience: ref,
          price: { price, currency: loaded.currency },
          recurrence,
          timeZone: tutorTimeZone,
        },
        audience: loaded.audience,
        now: new Date(),
        createId: randomUUID,
      });
      await repository.save(series);
      await repository.saveLessons(lessons);
      for (const { id } of lessons) {
        await publish({ type: "lesson.changed", actorId: actor.userId, lessonId: id });
      }
      await completeIfEnded(
        lessons.map(({ id }) => id),
        actor.userId,
      );
      await outbox.rescheduleSweep();

      const firstLessons = firstLessonsOf(lessons, uniqueWeekdays);
      const lastDate = lastOccurrenceDate(recurrence);
      const lastLesson =
        lastDate === null
          ? null
          : {
              startsAt: toOccurrenceStart(series, lastDate),
              endsAt: getEndsAt(toOccurrenceStart(series, lastDate), series.durationMinutes),
            };
      const first = lessons.find(({ id }) => id === firstLessonId) ?? lessons[0];
      if (first && first.startsAt > new Date()) {
        for (const student of loaded.students) {
          if (student.userId !== null) {
            await notifyCreated({
              userId: student.userId,
              studentId: student.id,
              lesson: {
                id: first.id,
                startsAt: first.startsAt,
                endsAt: first.endsAt,
                tutorName: workspace.name,
                studentName: loaded.groupName === null ? student.name : null,
                groupName: loaded.groupName,
              },
              series: { intervalWeeks, firstLessons, lastLesson },
            });
          }
        }
      }
      return { id: firstLessonId };
    });
  }
}

function firstLessonsOf(
  lessons: { seriesDate: string; startsAt: Date; endsAt: Date }[],
  isoWeekdays: number[],
): [{ startsAt: Date; endsAt: Date }, ...{ startsAt: Date; endsAt: Date }[]] {
  const firstByWeekday = isoWeekdays
    .flatMap((weekday) => {
      const lesson = lessons.find(({ seriesDate }) => isoWeekday(seriesDate) === weekday);
      return lesson ? [{ startsAt: lesson.startsAt, endsAt: lesson.endsAt }] : [];
    })
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const [first, ...rest] = firstByWeekday;
  if (!first) {
    throw new Error("The series has no first lessons");
  }
  return [first, ...rest];
}

function lastOccurrenceDate(recurrence: {
  startDate: string;
  isoWeekdays: number[];
  intervalWeeks: number;
  endDate: string | null;
  occurrenceCount: number | null;
}): string | null {
  if (recurrence.endDate === null && recurrence.occurrenceCount === null) {
    return null;
  }
  const until = recurrence.endDate ?? "2100-01-01";
  return listOccurrenceDates(recurrence, until).at(-1) ?? null;
}

function isoWeekday(date: string): number {
  return Temporal.PlainDate.from(date).dayOfWeek;
}
