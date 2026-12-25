export const LessonSeriesErrorCode = {
  NotFound: "LESSON_SERIES_NOT_FOUND",
  AudienceNotFound: "LESSON_SERIES_AUDIENCE_NOT_FOUND",
  NoLessons: "LESSON_SERIES_NO_LESSONS",
  StartsInPast: "LESSON_SERIES_STARTS_IN_PAST",
  NothingToChange: "LESSON_SERIES_NOTHING_TO_CHANGE",
} as const;
export type LessonSeriesErrorCodeType = (typeof LessonSeriesErrorCode)[keyof typeof LessonSeriesErrorCode];
