import { type InferClientErrorUnion, isDefinedError } from "@orpc/client";
import type { AppClientType } from "@workspace/contract/app.contract";
import { BillingErrorCode } from "@workspace/contract/billing/billing.error-code";

export function isDiscountTooLarge(error: InferClientErrorUnion<AppClientType["billing"]["charge"]>): boolean {
  return isDefinedError(error) && error.data.code === BillingErrorCode.DiscountTooLarge;
}
