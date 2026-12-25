export const PaymentErrorCode = {
  NotFound: "PAYMENT_NOT_FOUND",
  LessonNotFound: "PAYMENT_LESSON_NOT_FOUND",
} as const;
export type PaymentErrorCodeType = (typeof PaymentErrorCode)[keyof typeof PaymentErrorCode];
