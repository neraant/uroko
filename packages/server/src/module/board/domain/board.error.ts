import { BoardErrorCode } from "@workspace/contract/board/board.error-code";
import { ForbiddenError, NotFoundError, ValidationError } from "#src/shared/error/app.error";

export const BoardErrors = {
  notFound: () => new NotFoundError(BoardErrorCode.NotFound, "Board not found"),
  drawingForbidden: () => new ForbiddenError(BoardErrorCode.DrawingForbidden, "Drawing on this board is not allowed"),
  changeInvalid: () => new ValidationError(BoardErrorCode.ChangeInvalid, "The change is not a valid Yjs update"),
  changeTooLarge: () => new ValidationError(BoardErrorCode.ChangeTooLarge, "The change is too large"),
  tooManyImages: () => new ValidationError(BoardErrorCode.TooManyImages, "The board has too many images"),
  imageNotSupported: () => new ValidationError(BoardErrorCode.ImageNotSupported, "The file is not a supported image"),
  full: () => new ValidationError(BoardErrorCode.Full, "The board has reached its size limit"),
};
