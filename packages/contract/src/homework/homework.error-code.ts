export const HomeworkErrorCode = {
  NotFound: "HOMEWORK_NOT_FOUND",
  HasSubmissions: "HOMEWORK_HAS_SUBMISSIONS",
} as const;
export type HomeworkErrorCodeType = (typeof HomeworkErrorCode)[keyof typeof HomeworkErrorCode];
