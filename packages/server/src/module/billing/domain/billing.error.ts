import { BillingErrorCode } from "@workspace/contract/billing/billing.error-code";
import { NotFoundError, ValidationError } from "#src/shared/error/app.error";

export const BillingErrors = {
  chargeNotFound: () => new NotFoundError(BillingErrorCode.ChargeNotFound, "Charge not found"),
  studentNotFound: () => new NotFoundError(BillingErrorCode.StudentNotFound, "Student not found"),
  discountTooLarge: () =>
    new ValidationError(BillingErrorCode.DiscountTooLarge, "The discount is larger than the charge"),
};
