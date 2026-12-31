import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { NotFoundError, ValidationError } from "#src/shared/error/app.error";

export const LessonErrors = {
  notFound: () => new NotFoundError(LessonErrorCode.NotFound, "Lesson not found"),
  audienceNotFound: () => new NotFoundError(LessonErrorCode.AudienceNotFound, "Student or group not found"),
  studentArchived: () => new ValidationError(LessonErrorCode.StudentArchived, "The student is archived"),
  groupTooLarge: () => new ValidationError(LessonErrorCode.GroupTooLarge, "The group is too large for a call in Uroko"),
  groupEmpty: () => new ValidationError(LessonErrorCode.GroupEmpty, "The group has no members"),
  notScheduled: () =>
    new ValidationError(LessonErrorCode.NotScheduled, "Only a scheduled lesson can be changed, moved or cancelled"),
  notEnded: () => new ValidationError(LessonErrorCode.NotEnded, "The lesson has not ended yet"),
  notCompleted: () => new ValidationError(LessonErrorCode.NotCompleted, "The lesson is not completed"),
};
