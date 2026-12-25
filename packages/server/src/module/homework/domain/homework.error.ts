import { HomeworkErrorCode } from "@workspace/contract/homework/homework.error-code";
import { ConflictError, NotFoundError, ValidationError } from "#src/shared/error/app.error";

export const HomeworkErrors = {
  notFound: () => new NotFoundError(HomeworkErrorCode.NotFound, "Homework not found"),
  hasSubmissions: () => new ConflictError(HomeworkErrorCode.HasSubmissions, "Students have already submitted work"),
  noStudents: () => new ValidationError(HomeworkErrorCode.NoStudents, "Choose at least one student"),
  studentUnavailable: () =>
    new ValidationError(HomeworkErrorCode.StudentUnavailable, "A chosen student cannot get this homework"),
  lessonUnavailable: () => new ValidationError(HomeworkErrorCode.LessonUnavailable, "The lesson is not available"),
  dueInPast: () => new ValidationError(HomeworkErrorCode.DueInPast, "The due date has already passed"),
};
