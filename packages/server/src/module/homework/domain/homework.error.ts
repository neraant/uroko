import { HomeworkErrorCode } from "@workspace/contract/homework/homework.error-code";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "#src/shared/error/app.error";

export const HomeworkErrors = {
  notFound: () => new NotFoundError(HomeworkErrorCode.NotFound, "Homework not found"),
  hasSubmissions: () => new ConflictError(HomeworkErrorCode.HasSubmissions, "Students have already submitted work"),
  noStudents: () => new ValidationError(HomeworkErrorCode.NoStudents, "Choose at least one student"),
  studentUnavailable: () =>
    new ValidationError(HomeworkErrorCode.StudentUnavailable, "A chosen student cannot get this homework"),
  lessonUnavailable: () => new ValidationError(HomeworkErrorCode.LessonUnavailable, "The lesson is not available"),
  readOnly: () => new ForbiddenError(HomeworkErrorCode.ReadOnly, "An archived student can only read"),
  emptyWork: () => new ValidationError(HomeworkErrorCode.EmptyWork, "Add text or a file"),
  notEditable: () => new ConflictError(HomeworkErrorCode.NotEditable, "The work is already submitted"),
  notWithdrawable: () => new ConflictError(HomeworkErrorCode.NotWithdrawable, "The work can't be withdrawn"),
  submittedByStudent: () =>
    new ConflictError(HomeworkErrorCode.SubmittedByStudent, "This student submits work themselves"),
  notReviewable: () => new ConflictError(HomeworkErrorCode.NotReviewable, "The work is not waiting for this review"),
  commentRequired: () =>
    new ValidationError(HomeworkErrorCode.CommentRequired, "Say what to change before returning the work"),
  dueInPast: () => new ValidationError(HomeworkErrorCode.DueInPast, "The due date has already passed"),
};
