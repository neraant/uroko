import { z } from "zod";
import { EARLIEST_PAYMENT_DATE, paymentDtoSchema } from "#src/billing/payment.schema";
import { currencySchema } from "#src/shared/currency.schema";

const LATEST_DATE = "2100-01-01";

const periodDateSchema = z.iso.date().refine((date) => date >= EARLIEST_PAYMENT_DATE && date <= LATEST_DATE);

/** Calendar days in the tutor's time zone, both included. */
export const billingPeriodSchema = z
  .object({ from: periodDateSchema, to: periodDateSchema })
  .refine(({ from, to }) => from <= to, { path: ["to"] });
export type BillingPeriodType = z.infer<typeof billingPeriodSchema>;

const periodTotalSchema = z.object({ currency: currencySchema, charged: z.int(), received: z.int() });
export type PeriodTotalType = z.infer<typeof periodTotalSchema>;
export const periodTotalListSchema = z.array(periodTotalSchema);

export const ReminderState = { Available: "available", SentToday: "sent_today", NoAccount: "no_account" } as const;
export type ReminderStateType = (typeof ReminderState)[keyof typeof ReminderState];

const moneySchema = z.object({ amount: z.int().positive(), currency: currencySchema });
export type DebtTotalType = z.infer<typeof moneySchema>;

const debtSchema = moneySchema.extend({
  studentId: z.uuid(),
  studentName: z.string(),
  reminder: z.enum(ReminderState),
});
export type DebtType = z.infer<typeof debtSchema>;

export const debtOverviewSchema = z.object({ debts: z.array(debtSchema), totals: z.array(moneySchema) });
export type DebtOverviewType = z.infer<typeof debtOverviewSchema>;

export const remindDebtorInputSchema = z.object({ studentId: z.uuid() });
export type RemindDebtorInputType = z.infer<typeof remindDebtorInputSchema>;

const periodPaymentSchema = paymentDtoSchema.extend({ studentName: z.string() });
export type PeriodPaymentType = z.infer<typeof periodPaymentSchema>;
export const periodPaymentListSchema = z.array(periodPaymentSchema);
