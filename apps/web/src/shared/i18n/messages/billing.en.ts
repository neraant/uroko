import { BillingErrorCode, type BillingErrorCodeType } from "@workspace/contract/billing/billing.error-code";
import { ChargeKind } from "@workspace/contract/billing/charge.schema";
import { PaymentErrorCode, type PaymentErrorCodeType } from "@workspace/contract/billing/payment.error-code";
import { ReminderErrorCode, type ReminderErrorCodeType } from "@workspace/contract/billing/reminder.error-code";

export const billingEn = {
  page: {
    title: "Payments",
    empty: {
      title: "No charges or payments yet",
      description: "Charges, payments and the balance will be shown here.",
    },
  },
  debts: {
    title: "Debts",
    empty: "Nobody owes you anything.",
    more: "And {count, plural, one {# more student} other {# more students}}.",
    openPayments: "Open payments",
    total: "Total",
    remind: "Send a reminder",
    remindName: "Send a payment reminder to {name}",
    sentToday: "Reminded today",
    noAccount: "No account to remind",
  },
  period: {
    title: "Totals for a period",
    label: "Period",
    presets: {
      this_month: "This month",
      last_month: "Last month",
      this_year: "This year",
      custom: "Choose dates",
    },
    from: "From",
    to: "To",
    empty: "Nothing was charged or received in this period.",
    currency: "Currency",
    charged: "Charged",
    received: "Received",
    export: "Export payments to CSV",
    columns: {
      paidOn: "Date",
      student: "Student",
      amount: "Amount",
      currency: "Currency",
      method: "Payment method",
      comment: "Comment",
    },
  },
  balance: {
    debt: "Debt",
    prepayment: "Prepayment",
    settled: "Balance",
    withTutor: "Tutor: {name}",
    empty: "Your balance with each tutor will appear here.",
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
  charge: {
    list: {
      title: "Charges",
      empty: {
        title: "No charges yet",
        description: "Completed lessons are charged by themselves. Add a charge for anything else, like a textbook.",
      },
    },
    kind: {
      [ChargeKind.Lesson]: "Lesson",
      [ChargeKind.Manual]: "Charge",
      [ChargeKind.Package]: "Lesson package",
    },
    withDiscount: "{amount} minus {discount} discount",
    fields: {
      description: "What for",
      amount: "Amount",
      discount: "Discount",
      discountHint: "An amount of money, not a percentage",
    },
    create: {
      open: "Add charge",
      title: "New charge",
    },
    edit: {
      open: "Edit",
      title: "Edit charge",
    },
    discount: {
      open: "Discount",
      title: "Lesson discount",
    },
    delete: {
      open: "Delete",
      title: "Delete this charge?",
      description: "“{name}” will disappear from the charges, and the balance will change.",
      submit: "Delete",
    },
    save: "Save",
    cancel: "Cancel",
  },
  errors: {
    [BillingErrorCode.ChargeNotFound]: "This charge no longer exists. Reload the page.",
    [BillingErrorCode.StudentNotFound]: "We couldn’t find this student",
    [BillingErrorCode.DiscountTooLarge]: "The discount can’t be larger than the amount",
    [PaymentErrorCode.NotFound]: "This payment no longer exists. Reload the page.",
    [PaymentErrorCode.LessonNotFound]: "We couldn’t find this lesson.",
    [ReminderErrorCode.NoDebt]: "This student no longer owes anything",
    [ReminderErrorCode.NoAccount]: "This student isn’t connected to an account, so there is nowhere to send a reminder",
    [ReminderErrorCode.AlreadySent]: "You have already sent a reminder today",
  } satisfies Record<BillingErrorCodeType | PaymentErrorCodeType | ReminderErrorCodeType, string>,
} as const;
