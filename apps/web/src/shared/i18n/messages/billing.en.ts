import { BillingErrorCode, type BillingErrorCodeType } from "@workspace/contract/billing/billing.error-code";
import { ChargeKind } from "@workspace/contract/billing/charge.schema";

export const billingEn = {
  page: {
    title: "Payments",
    empty: {
      title: "No charges or payments yet",
      description: "Charges, payments and the balance will be shown here.",
    },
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
  } satisfies Record<BillingErrorCodeType, string>,
} as const;
