import { BoardErrorCode } from "@workspace/contract/board/board.error-code";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { StudentErrorCode } from "@workspace/contract/student/student.error-code";
import { ForbiddenError, NotFoundError, ValidationError } from "#src/shared/error/app.error";

export const BoardErrors = {
  notFound: () => new NotFoundError(BoardErrorCode.NotFound, "Board not found"),
  lessonNotFound: () => new NotFoundError(LessonErrorCode.NotFound, "Lesson not found"),
  studentNotFound: () => new NotFoundError(StudentErrorCode.NotFound, "Student not found"),
  templateNotAttachable: () =>
    new ValidationError(BoardErrorCode.TemplateNotAttachable, "A template is attached to a lesson only as a copy"),
  drawingForbidden: () => new ForbiddenError(BoardErrorCode.DrawingForbidden, "Drawing on this board is not allowed"),
  changeInvalid: () => new ValidationError(BoardErrorCode.ChangeInvalid, "The change is not a valid Yjs update"),
  changeTooLarge: () => new ValidationError(BoardErrorCode.ChangeTooLarge, "The change is too large"),
  tooManyImages: () => new ValidationError(BoardErrorCode.TooManyImages, "The board has too many images"),
  imageNotSupported: () => new ValidationError(BoardErrorCode.ImageNotSupported, "The file is not a supported image"),
  full: () => new ValidationError(BoardErrorCode.Full, "The board has reached its size limit"),
};
