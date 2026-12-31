import type { CompleteIfEndedType } from "#src/module/lesson/application/port/lesson-outcome.port";
import type {
  LessonCreatedNoticeType,
  LessonPeoplePortType,
  TimeRangeType,
} from "#src/module/lesson/application/port/lesson.port";
import type {
  EditableLessonType,
  LessonSeriesType,
  SeriesLessonType,
} from "#src/module/lesson/domain/lesson-series.entity";
import type { AppEventType } from "#src/shared/event/app.event";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

export type LessonSeriesRepositoryType = {
  save(series: LessonSeriesType): Promise<void>;
  saveLessons(lessons: EditableLessonType[]): Promise<void>;
  findForUpdate(id: string): Promise<LessonSeriesType | null>;
  listFollowing(series: LessonSeriesType, fromDate: string): Promise<LessonSeriesType[]>;
  findIdsToExtend(horizon: string): Promise<string[]>;
  findLesson(tutorId: string, lessonId: string): Promise<{ seriesId: string | null; seriesDate: string | null } | null>;
  findLessonForUpdate(lessonId: string): Promise<EditableLessonType | null>;
  listLessonsForUpdate(seriesId: string): Promise<SeriesLessonType[]>;
  listOfStudentForUpdate(studentId: string): Promise<LessonSeriesType[]>;
  listUpcomingOfStudentForUpdate(studentId: string, after: Date): Promise<EditableLessonType[]>;
  cancelLessons(ids: string[], cancellation: { reason: string | null; isCharged: boolean }): Promise<void>;
  lockGroup(groupId: string): Promise<void>;
};

export type SeriesCreatedNoticeType = LessonCreatedNoticeType & {
  series: {
    intervalWeeks: 1 | 2;
    firstLessons: [{ startsAt: Date; endsAt: Date }, ...{ startsAt: Date; endsAt: Date }[]];
    lastLesson: { startsAt: Date; endsAt: Date } | null;
  };
};

export type LessonChangeNoticeType = Pick<LessonCreatedNoticeType, "userId" | "studentId"> & {
  lesson: LessonCreatedNoticeType["lesson"] & { topic: string | null };
  isSeries: boolean;
  reason: string | null;
} & ({ change: "rescheduled"; previous: TimeRangeType } | { change: "cancelled" });

export type SeriesContextType = {
  series: LessonSeriesRepositoryType;
  people: Pick<LessonPeoplePortType, "students" | "groups">;
  outbox: Pick<OutboxPortType, "rescheduleSweep">;
  notifyCreated: (notice: SeriesCreatedNoticeType) => Promise<void>;
  notifyChanged: (notice: LessonChangeNoticeType) => Promise<void>;
  publish: (event: AppEventType<"lesson.changed" | "lesson.placeChanged" | "lesson.cancelled">) => Promise<void>;
  completeIfEnded: CompleteIfEndedType;
};

export type SeriesTransactionType = <TResult>(
  work: (context: SeriesContextType) => Promise<TResult>,
) => Promise<TResult>;
