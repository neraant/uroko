import { LessonSeriesErrorCode } from "@workspace/contract/lesson/lesson-series.error-code";
import { ConflictError, NotFoundError, ValidationError } from "#src/shared/error/app.error";

export const LessonSeriesErrors = {
  notFound: () => new NotFoundError(LessonSeriesErrorCode.NotFound, "Lesson not found"),
  audienceNotFound: () => new NotFoundError(LessonSeriesErrorCode.AudienceNotFound, "Student or group not found"),
  noLessons: () => new ValidationError(LessonSeriesErrorCode.NoLessons, "The series has no lessons in 12 months"),
  startsInPast: () => new ValidationError(LessonSeriesErrorCode.StartsInPast, "The series starts in the past"),
  nothingToChange: () => new ConflictError(LessonSeriesErrorCode.NothingToChange, "No upcoming lessons to change"),
};
