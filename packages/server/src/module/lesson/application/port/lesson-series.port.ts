import type { LessonAudienceType } from "#src/module/lesson/domain/lesson.entity";
import type {
  AudienceRefType,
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
  findIdsToExtend(horizon: string): Promise<string[]>;
  findLesson(tutorId: string, lessonId: string): Promise<{ seriesId: string | null; seriesDate: string | null } | null>;
  findLessonForUpdate(lessonId: string): Promise<EditableLessonType | null>;
  listLessonsForUpdate(seriesId: string): Promise<SeriesLessonType[]>;
};

export type SeriesContextType = {
  series: LessonSeriesRepositoryType;
  outbox: Pick<OutboxPortType, "rescheduleSweep">;
  /** `null` if the tutor has no such student or group. */
  findAudience: (tutorId: string, ref: AudienceRefType) => Promise<LessonAudienceType | null>;
  publish: (event: AppEventType<"lesson.changed">) => Promise<void>;
};

export type SeriesTransactionType = <TResult>(
  work: (context: SeriesContextType) => Promise<TResult>,
) => Promise<TResult>;
