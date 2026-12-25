export const StudentErrorCode = {
  NotFound: "STUDENT_NOT_FOUND",
  CurrencyLocked: "STUDENT_CURRENCY_LOCKED",
} as const;
export type StudentErrorCodeType = (typeof StudentErrorCode)[keyof typeof StudentErrorCode];
