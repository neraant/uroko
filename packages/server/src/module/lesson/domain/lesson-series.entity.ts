import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import {
  assertFitsFormat,
  createLesson,
  fixPlace,
  getEndsAt,
  type LessonAudienceType,
  type LessonParticipantType,
  type LessonType,
  type MoneyType,
  type PlaceType,
} from "#src/module/lesson/domain/lesson.entity";
import { LessonSeriesErrors } from "#src/module/lesson/domain/lesson-series.error";
import {
  getDayAfter,
  getDayBefore,
  getGenerationHorizon,
  getToday,
  listOccurrenceDates,
  type OccurrenceTimeType,
  type RecurrenceType,
  splitRecurrence,
  toOccurrenceStart,
} from "#src/module/lesson/domain/lesson-series.recurrence";

export type SeriesTemplateType = PlaceType & {
  startTime: string;
  durationMinutes: number;
  price: MoneyType;
  topic: string | null;
};

export type AudienceRefType = { studentId: string; groupId: null } | { studentId: null; groupId: string };

export type LessonSeriesType = SeriesTemplateType &
  OccurrenceTimeType & {
    id: string;
    tutorId: string;
    audience: AudienceRefType;
    recurrence: RecurrenceType;
    generatedUntil: string;
  };

type SeriesLinkType = { seriesId: string; seriesDate: string };

export type SeriesLessonType = LessonType & SeriesLinkType & { topic: string | null };

export type EditableLessonType = Omit<SeriesLessonType, keyof SeriesLinkType> &
  (SeriesLinkType | { seriesId: null; seriesDate: null });

type NewSeriesType = Omit<LessonSeriesType, "generatedUntil">;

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

export function createSeries({
  series,
  ...generation
}: Omit<ExtendSeriesType, "series"> & { series: NewSeriesType }): ReturnType<typeof extendSeries> & {
  firstLessonId: string;
} {
  const { startDate } = series.recurrence;
  if (startDate < getToday(generation.now, series.timeZone)) throw LessonSeriesErrors.startsInPast();

  const created = extendSeries({
    ...generation,
    series: { ...series, ...fixPlace(series), generatedUntil: getDayBefore(startDate) },
  });
  const [first] = created.lessons;
  if (!first) throw LessonSeriesErrors.noLessons();
  return { ...created, firstLessonId: first.id };
}

export function extendSeries({ series, audience, now, createId }: ExtendSeriesType): {
  series: LessonSeriesType;
  lessons: SeriesLessonType[];
} {
  const horizon = getGenerationHorizon(now, series.timeZone);
  const { id, tutorId, format, meetUrl, topic, durationMinutes, price } = series;
  if (horizon <= series.generatedUntil) return { series, lessons: [] };

  const today = getToday(now, series.timeZone);
  const lessons = listOccurrenceDates(series.recurrence, horizon)
    .filter((date) => date > series.generatedUntil && date >= today)
    .map((seriesDate) => ({
      ...createLesson({
        id: createId(),
        tutorId,
        audience,
        startsAt: toOccurrenceStart(series, seriesDate),
        durationMinutes,
        format,
        meetUrl,
        basePrice: price,
      }),
      seriesId: id,
      seriesDate,
      topic,
    }));
  return { series: { ...series, generatedUntil: horizon }, lessons };
}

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
    ...fixPlace({ ...series, ...changes }),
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

export const endSeries = (series: LessonSeriesType, fromDate: string): LessonSeriesType => ({
  ...series,
  recurrence: splitRecurrence(series.recurrence, fromDate).before,
});

export function stopGenerating(series: LessonSeriesType): LessonSeriesType {
  const { recurrence, generatedUntil } = series;
  const { endDate, occurrenceCount } = recurrence;
  const isGenerated =
    (endDate !== null && endDate <= generatedUntil) ||
    (occurrenceCount !== null && listOccurrenceDates(recurrence, generatedUntil).length === occurrenceCount);
  return isGenerated ? series : endSeries(series, getDayAfter(generatedUntil));
}

export function changeLesson<TLesson extends EditableLessonType>(
  lesson: TLesson,
  { price, durationMinutes, ...changes }: Partial<Omit<SeriesTemplateType, "startTime">>,
  audience: LessonAudienceType,
): TLesson {
  const changed = { ...lesson, ...changes };
  assertFitsFormat(changed.format, changed.participants.length);
  return {
    ...changed,
    ...fixPlace(changed),
    endsAt: durationMinutes === undefined ? lesson.endsAt : getEndsAt(lesson.startsAt, durationMinutes),
    participants: price
      ? lesson.participants.map((participant) =>
          hasPersonalPrice(participant, audience) ? participant : { ...participant, ...price },
        )
      : lesson.participants,
  };
}

export const isUpcoming = ({ status, startsAt }: LessonType, now: Date): boolean =>
  status === LessonStatus.Scheduled && startsAt > now;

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
