import { NotFoundError, ValidationError } from "#src/shared/error/app.error";

export const BoardErrors = {
  notFound: () => new NotFoundError("BOARD_NOT_FOUND", "Board not found"),
  changeInvalid: () => new ValidationError("BOARD_CHANGE_INVALID", "The change is not a valid Yjs update"),
  changeTooLarge: () => new ValidationError("BOARD_CHANGE_TOO_LARGE", "The change is too large"),
  full: () => new ValidationError("BOARD_FULL", "The board has reached its size limit"),
};
