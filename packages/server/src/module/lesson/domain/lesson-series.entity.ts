import type { LessonFormatType } from "@workspace/contract/lesson/lesson.schema";
import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import {
  assertFitsFormat,
  createLesson,
  getEndsAt,
  type LessonAudienceType,
  type LessonParticipantType,
  type LessonType,
  type MoneyType,
} from "#src/module/lesson/domain/lesson.entity";
import {
  getDayBefore,
  getGenerationHorizon,
  listOccurrenceDates,
  type OccurrenceTimeType,
  type RecurrenceType,
  splitRecurrence,
  toOccurrenceStart,
} from "#src/module/lesson/domain/lesson-series.recurrence";

type PlaceType = { format: LessonFormatType; meetUrl: string | null };

type SeriesTemplateType = PlaceType & {
  startTime: string;
  durationMinutes: number;
  price: MoneyType;
  topic: string | null;
};

export type LessonSeriesType = SeriesTemplateType &
  OccurrenceTimeType & {
    id: string;
    tutorId: string;
    recurrence: RecurrenceType;
    generatedUntil: string;
  };

export type SeriesLessonType = LessonType & PlaceType & { seriesId: string; seriesDate: string; topic: string | null };

type ExtendSeriesType = {
  series: LessonSeriesType;
  audience: LessonAudienceType;
  now: Date;
  createId: () => string;
};

type ChangeSeriesType = {
  series: LessonSeriesType;
  lessons: SeriesLessonType[];
  audience: LessonAudienceType;
  fromDate: string;
  changes: Partial<SeriesTemplateType>;
  now: Date;
  createId: () => string;
};

export function extendSeries({ series, audience, now, createId }: ExtendSeriesType): {
  series: LessonSeriesType;
  lessons: SeriesLessonType[];
} {
  const horizon = getGenerationHorizon(now, series.timeZone);
  const { id, tutorId, format, meetUrl, topic, durationMinutes, price } = series;
  if (horizon <= series.generatedUntil) return { series, lessons: [] };

  const lessons = listOccurrenceDates(series.recurrence, horizon)
    .filter((date) => date > series.generatedUntil)
    .map((seriesDate) => ({
      ...createLesson({
        id: createId(),
        tutorId,
        audience,
        startsAt: toOccurrenceStart(series, seriesDate),
        durationMinutes,
        format,
        basePrice: price,
      }),
      seriesId: id,
      seriesDate,
      meetUrl,
      topic,
    }));
  return { series: { ...series, generatedUntil: horizon }, lessons };
}

/** Lessons on or after `fromDate` join the changed series, and only the upcoming ones take the changes. */
export function changeSeries({ series, lessons, audience, fromDate, changes, now, createId }: ChangeSeriesType): {
  ended: LessonSeriesType | null;
  current: LessonSeriesType;
  lessons: SeriesLessonType[];
} {
  const { before, following } = splitRecurrence(series.recurrence, fromDate);
  const isSplit = listOccurrenceDates(before, getDayBefore(fromDate)).length > 0;
  const current: LessonSeriesType = {
    ...series,
    ...changes,
    ...(isSplit && { id: createId(), recurrence: following }),
  };

  return {
    ended: isSplit ? { ...series, recurrence: before } : null,
    current,
    lessons: lessons
      .filter(({ seriesDate }) => seriesDate >= fromDate)
      .map((lesson) => ({
        ...(isUpcoming(lesson, now) ? followSeries(lesson, series, current, audience) : lesson),
        seriesId: current.id,
      })),
  };
}

export const isUpcoming = ({ status, startsAt }: LessonType, now: Date): boolean =>
  status === LessonStatus.Scheduled && startsAt > now;

/** A value that was edited in one lesson differs from the old series, and the lesson keeps it. */
function followSeries(
  lesson: SeriesLessonType,
  old: LessonSeriesType,
  current: LessonSeriesType,
  audience: LessonAudienceType,
): SeriesLessonType {
  const oldStart = toOccurrenceStart(old, lesson.seriesDate);
  const followsTime =
    lesson.startsAt.getTime() === oldStart.getTime() &&
    lesson.endsAt.getTime() === getEndsAt(oldStart, old.durationMinutes).getTime();
  const startsAt = followsTime ? toOccurrenceStart(current, lesson.seriesDate) : lesson.startsAt;
  const followsPlace = lesson.format === old.format && lesson.meetUrl === old.meetUrl;
  const { format, meetUrl } = followsPlace ? current : lesson;
  assertFitsFormat(format, lesson.participants.length);

  return {
    ...lesson,
    startsAt,
    endsAt: followsTime ? getEndsAt(startsAt, current.durationMinutes) : lesson.endsAt,
    format,
    meetUrl,
    topic: lesson.topic === old.topic ? current.topic : lesson.topic,
    participants: lesson.participants.map((participant) =>
      hasPrice(participant, old.price) && !hasPersonalPrice(participant, audience)
        ? { ...participant, ...current.price }
        : participant,
    ),
  };
}

const hasPrice = (participant: LessonParticipantType, { price, currency }: MoneyType): boolean =>
  participant.price === price && participant.currency === currency;

const hasPersonalPrice = ({ studentId }: LessonParticipantType, audience: LessonAudienceType): boolean =>
  audience.groupId !== null &&
  audience.members.some((member) => member.studentId === studentId && member.personalPrice !== null);
