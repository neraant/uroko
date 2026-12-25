import { z } from "zod";
import { paymentDtoSchema } from "#src/billing/payment.schema";
import { currencySchema } from "#src/shared/currency.schema";

export const ChargeState = { Paid: "paid", PartlyPaid: "partly_paid", Unpaid: "unpaid" } as const;
export type ChargeStateType = (typeof ChargeState)[keyof typeof ChargeState];

export const getAccountInputSchema = z.object({ id: z.uuid() });
export type GetAccountInputType = z.infer<typeof getAccountInputSchema>;

const accountChargeSchema = z.object({
  id: z.uuid(),
  kind: z.enum(["lesson", "manual", "package"]),
  lessonId: z.uuid().nullable(),
  description: z.string().nullable(),
  amount: z.int(),
  discount: z.int(),
  currency: currencySchema,
  due: z.int(),
  covered: z.int(),
  state: z.enum(ChargeState),
  chargedAt: z.date(),
});
export type AccountChargeType = z.infer<typeof accountChargeSchema>;

export const accountDtoSchema = z.object({
  studentId: z.uuid(),
  currency: currencySchema,
  balance: z.int(),
  charges: z.array(accountChargeSchema),
  payments: z.array(paymentDtoSchema),
});
export type AccountDtoType = z.infer<typeof accountDtoSchema>;

const accountSummarySchema = z.object({
  studentId: z.uuid(),
  tutorName: z.string(),
  currency: currencySchema,
  balance: z.int(),
});
export const accountSummaryListSchema = z.array(accountSummarySchema);
export type AccountSummaryType = z.infer<typeof accountSummarySchema>;
