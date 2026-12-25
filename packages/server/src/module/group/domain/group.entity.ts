import type { CurrencyType } from "@workspace/contract/shared/currency.schema";

export type GroupType = {
  id: string;
  tutorId: string;
  name: string;
  subject: string | null;
  lessonPrice: number;
  currency: CurrencyType;
  createdAt: Date;
};

export type GroupMemberType = {
  studentId: string;
  lessonPrice: number | null;
};
