export const StudentErrorCode = {
  NotFound: "STUDENT_NOT_FOUND",
} as const;
export type StudentErrorCodeType = (typeof StudentErrorCode)[keyof typeof StudentErrorCode];
