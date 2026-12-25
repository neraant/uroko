import type { ChargeDtoType } from "@workspace/contract/billing/charge.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import { BillingErrors } from "#src/module/billing/domain/billing.error";

export type BillableLessonType = {
  id: string;
  status: "scheduled" | "completed" | "cancelled";
  endsAt: Date;
  participants: {
    studentId: string;
    price: number;
    discount: number;
    currency: CurrencyType;
    isCharged: boolean;
  }[];
};

export type ChargeType = ChargeDtoType & { studentId: string };

export type LessonChargeType = Omit<ChargeType, "kind" | "description" | "lessonId"> & { lessonId: string };

export function assertDiscountFits({ amount, discount }: { amount: number; discount: number }): void {
  if (discount > amount) {
    throw BillingErrors.discountTooLarge();
  }
}
