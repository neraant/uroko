import type { PaymentValuesType } from "@workspace/contract/billing/payment.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";

export type PaymentType = PaymentValuesType & {
  id: string;
  studentId: string;
  currency: CurrencyType;
  deletedAt: Date | null;
  createdAt: Date;
};

export type PaymentRevisionType = {
  id: string;
  paymentId: string;
  changedBy: string | null;
  previous: PaymentValuesType;
  createdAt: Date;
};

export const toPaymentValues = ({ amount, paidOn, method, comment }: PaymentValuesType): PaymentValuesType => ({
  amount,
  paidOn,
  method,
  comment,
});

export const isSamePayment = (a: PaymentValuesType, b: PaymentValuesType): boolean =>
  a.amount === b.amount && a.paidOn === b.paidOn && a.method === b.method && a.comment === b.comment;
