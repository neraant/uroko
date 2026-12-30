import { z } from "zod";
import {
  accountDtoSchema,
  accountSummaryListSchema,
  getAccountInputSchema,
  lessonPaymentListSchema,
  lessonPaymentsInputSchema,
} from "#src/billing/account.schema";
import {
  chargeDtoSchema,
  createChargeInputSchema,
  deleteChargeInputSchema,
  listChargesInputSchema,
  setLessonDiscountInputSchema,
  updateChargeInputSchema,
} from "#src/billing/charge.schema";
import {
  billingPeriodSchema,
  debtOverviewSchema,
  periodPaymentListSchema,
  periodTotalListSchema,
  remindDebtorInputSchema,
} from "#src/billing/overview.schema";
import {
  deletePaymentInputSchema,
  listPaymentChangesInputSchema,
  paymentChangeDtoSchema,
  paymentDtoSchema,
  recordPaymentInputSchema,
  updatePaymentInputSchema,
} from "#src/billing/payment.schema";
import { oc } from "#src/shared/base.contract";

const tags = ["Billing"];

export const billingContract = {
  charge: {
    list: oc
      .route({ method: "GET", path: "/students/{studentId}/charges", summary: "List a student's charges", tags })
      .input(listChargesInputSchema)
      .output(z.array(chargeDtoSchema)),
    create: oc
      .route({
        method: "POST",
        path: "/students/{studentId}/charges",
        successStatus: 201,
        summary: "Charge a student for something besides a lesson",
        tags,
      })
      .input(createChargeInputSchema)
      .output(chargeDtoSchema),
    update: oc
      .route({ method: "PATCH", path: "/charges/{id}", summary: "Correct a manual charge", tags })
      .input(updateChargeInputSchema)
      .output(chargeDtoSchema),
    setLessonDiscount: oc
      .route({ method: "PUT", path: "/charges/{id}/discount", summary: "Set the discount of a lesson charge", tags })
      .input(setLessonDiscountInputSchema)
      .output(z.void()),
    delete: oc
      .route({ method: "DELETE", path: "/charges/{id}", summary: "Delete a manual charge", tags })
      .input(deleteChargeInputSchema)
      .output(z.void()),
  },
  listAccounts: oc
    .route({ method: "GET", path: "/accounts", summary: "List your balances, one for each tutor", tags })
    .output(accountSummaryListSchema),
  getAccount: oc
    .route({ method: "GET", path: "/accounts/{id}", summary: "Charges, payments and balance of a student", tags })
    .input(getAccountInputSchema)
    .output(accountDtoSchema),
  listLessonPayments: oc
    .route({ method: "GET", path: "/lessons/{id}/payments", summary: "Whether a lesson is paid, by student", tags })
    .input(lessonPaymentsInputSchema)
    .output(lessonPaymentListSchema),
  recordPayment: oc
    .route({ method: "POST", path: "/payments", successStatus: 201, summary: "Record a payment", tags })
    .input(recordPaymentInputSchema)
    .output(paymentDtoSchema),
  updatePayment: oc
    .route({ method: "PUT", path: "/payments/{id}", summary: "Correct a payment", tags })
    .input(updatePaymentInputSchema)
    .output(paymentDtoSchema),
  deletePayment: oc
    .route({ method: "DELETE", path: "/payments/{id}", summary: "Delete a payment", tags })
    .input(deletePaymentInputSchema)
    .output(z.void()),
  listPaymentChanges: oc
    .route({
      method: "GET",
      path: "/accounts/{id}/payment-changes",
      summary: "Corrected and deleted payments of a student, newest first",
      tags,
    })
    .input(listPaymentChangesInputSchema)
    .output(z.array(paymentChangeDtoSchema)),
  listDebts: oc
    .route({ method: "GET", path: "/debts", summary: "Students in debt and the total for each currency", tags })
    .output(debtOverviewSchema),
  remindDebtor: oc
    .route({
      method: "POST",
      path: "/debts/{studentId}/reminders",
      successStatus: 201,
      summary: "Remind a student about the debt, at most once a day",
      tags,
    })
    .input(remindDebtorInputSchema)
    .output(z.void()),
  getPeriodTotals: oc
    .route({ method: "GET", path: "/payment-totals", summary: "Charged and received in a period, by currency", tags })
    .input(billingPeriodSchema)
    .output(periodTotalListSchema),
  listPeriodPayments: oc
    .route({ method: "GET", path: "/payments", summary: "Payments of all students in a period, oldest first", tags })
    .input(billingPeriodSchema)
    .output(periodPaymentListSchema),
};
