export const BillingErrorCode = {
  ChargeNotFound: "CHARGE_NOT_FOUND",
  StudentNotFound: "CHARGE_STUDENT_NOT_FOUND",
  DiscountTooLarge: "CHARGE_DISCOUNT_TOO_LARGE",
} as const;
export type BillingErrorCodeType = (typeof BillingErrorCode)[keyof typeof BillingErrorCode];
