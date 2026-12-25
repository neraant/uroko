export const GroupErrorCode = {
  NotFound: "GROUP_NOT_FOUND",
  MemberNotFound: "GROUP_MEMBER_NOT_FOUND",
  StudentNotFound: "GROUP_STUDENT_NOT_FOUND",
  MemberExists: "GROUP_MEMBER_EXISTS",
  PersonalPriceRequired: "GROUP_PERSONAL_PRICE_REQUIRED",
} as const;
export type GroupErrorCodeType = (typeof GroupErrorCode)[keyof typeof GroupErrorCode];
