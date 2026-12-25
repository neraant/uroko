export const BoardErrorCode = {
  NotFound: "BOARD_NOT_FOUND",
  DrawingForbidden: "BOARD_DRAWING_FORBIDDEN",
  ChangeInvalid: "BOARD_CHANGE_INVALID",
  ChangeTooLarge: "BOARD_CHANGE_TOO_LARGE",
  Full: "BOARD_FULL",
} as const;
export type BoardErrorCodeType = (typeof BoardErrorCode)[keyof typeof BoardErrorCode];
