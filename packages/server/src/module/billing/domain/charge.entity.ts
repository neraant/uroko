import type { CurrencyType } from "@workspace/contract/shared/currency.schema";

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

export type LessonChargeType = {
  id: string;
  lessonId: string;
  studentId: string;
  amount: number;
  discount: number;
  currency: CurrencyType;
  chargedAt: Date;
};
