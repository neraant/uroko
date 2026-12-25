import type { PaymentDtoType } from "@workspace/contract/billing/payment.schema";
import { type PaymentType, toPaymentValues } from "#src/module/billing/domain/payment.entity";

export function toPaymentDto(payment: PaymentType): PaymentDtoType {
  return { id: payment.id, currency: payment.currency, ...toPaymentValues(payment) };
}
