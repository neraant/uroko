import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { ValidationError } from "#src/shared/error/app.error";

export const LessonErrors = {
  groupTooLarge: () => new ValidationError(LessonErrorCode.GroupTooLarge, "The group is too large for a call in Uroko"),
  groupEmpty: () => new ValidationError(LessonErrorCode.GroupEmpty, "The group has no members"),
};
