import { z } from "zod";
import { currencySchema } from "#src/shared/currency.schema";
import { textSchema } from "#src/shared/text.schema";

export const PaymentMethod = { Cash: "cash", Card: "card", Transfer: "transfer", Other: "other" } as const;
export type PaymentMethodType = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const EARLIEST_PAYMENT_DATE = "2000-01-01";
const EARLIEST_TIME_ZONE_OFFSET_MS = 14 * 60 * 60_000;

const getLatestDateOnEarth = (): string =>
  new Date(Date.now() + EARLIEST_TIME_ZONE_OFFSET_MS).toISOString().slice(0, 10);

const paymentFieldsSchema = z.object({
  amount: z.int().min(1).max(1_000_000_000),
  paidOn: z.iso.date().refine((date) => date >= EARLIEST_PAYMENT_DATE && date <= getLatestDateOnEarth()),
  method: z.enum(PaymentMethod),
  comment: textSchema
    .max(500)
    .nullable()
    .transform((comment) => comment || null),
});

export const recordPaymentInputSchema = paymentFieldsSchema.extend({ studentId: z.uuid() });
export type RecordPaymentInputType = z.infer<typeof recordPaymentInputSchema>;
export type RecordPaymentFormType = z.input<typeof recordPaymentInputSchema>;

export const updatePaymentInputSchema = paymentFieldsSchema.extend({ id: z.uuid() });
export type UpdatePaymentInputType = z.infer<typeof updatePaymentInputSchema>;

export const deletePaymentInputSchema = z.object({ id: z.uuid() });
export type DeletePaymentInputType = z.infer<typeof deletePaymentInputSchema>;

const paymentValuesSchema = z.object({
  amount: z.int(),
  paidOn: z.string(),
  method: z.enum(PaymentMethod),
  comment: z.string().nullable(),
});
export type PaymentValuesType = z.infer<typeof paymentValuesSchema>;

export const paymentDtoSchema = paymentValuesSchema.extend({ id: z.uuid(), currency: currencySchema });
export type PaymentDtoType = z.infer<typeof paymentDtoSchema>;

export const listPaymentChangesInputSchema = z.object({ id: z.uuid() });
export type ListPaymentChangesInputType = z.infer<typeof listPaymentChangesInputSchema>;

export const paymentChangeDtoSchema = z.object({
  id: z.uuid(),
  changedAt: z.date(),
  isByAdmin: z.boolean(),
  currency: currencySchema,
  before: paymentValuesSchema,
  after: paymentValuesSchema.nullable(),
});
export type PaymentChangeDtoType = z.infer<typeof paymentChangeDtoSchema>;
