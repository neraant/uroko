import { PaymentErrorCode, type PaymentErrorCodeType } from "@workspace/contract/billing/payment.error-code";

export const billingEn = {
  page: {
    title: "Payments",
    empty: {
      title: "No charges or payments yet",
      description: "Charges, payments and the balance will be shown here.",
    },
  },
  balance: {
    debt: "Debt",
    prepayment: "Prepayment",
    settled: "Balance",
    withTutor: "Tutor: {name}",
  },
  account: {
    charges: "Charges",
    noCharges: "No charges yet",
    payments: "Payments",
    noPayments: "No payments yet",
    kinds: {
      lesson: "Lesson",
      manual: "Extra charge",
      package: "Lesson package",
    },
    states: {
      paid: "Paid",
      partly_paid: "Partly paid",
      unpaid: "Not paid",
    },
    discount: "Discount {amount}",
    covered: "{covered} of {due} paid",
  },
  lesson: {
    title: "Payment",
    empty: "Nothing has been charged for this lesson yet.",
  },
  payment: {
    record: "Record a payment",
    edit: "Edit payment",
    actions: "Actions for the payment of {amount}, {date}",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    fields: {
      amount: "Amount",
      paidOn: "Date",
      method: "Payment method",
      comment: "Comment",
      commentHint: "The student sees it too.",
    },
    methods: {
      cash: "Cash",
      card: "Card",
      transfer: "Bank transfer",
      other: "Other",
    },
    deletion: {
      title: "Delete this payment?",
      description: "{amount} from {date} will no longer count in the balance. The change history will keep it.",
    },
  },
  history: {
    open: "Change history",
    description: "Corrected and deleted payments, newest first.",
    empty: "No payment has been corrected or deleted yet",
    corrected: "Corrected",
    deleted: "Deleted",
    before: "Before",
    after: "After",
    byAdmin: "by the administrator",
  },
  errors: {
    [PaymentErrorCode.NotFound]: "This payment no longer exists. Reload the page.",
    [PaymentErrorCode.LessonNotFound]: "We couldn’t find this lesson.",
  } satisfies Record<PaymentErrorCodeType, string>,
} as const;
