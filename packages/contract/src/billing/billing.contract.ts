import { z } from "zod";
import {
  accountDtoSchema,
  accountSummaryListSchema,
  getAccountInputSchema,
  lessonPaymentListSchema,
  lessonPaymentsInputSchema,
} from "#src/billing/account.schema";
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
};
