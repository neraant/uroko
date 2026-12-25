import type { CurrencyType } from "@workspace/contract/shared/currency.schema";

export type GroupHeaderType = {
  id: string;
  tutorId: string;
  name: string;
  lessonPrice: number;
  currency: CurrencyType;
};

export type GroupMemberDetailsType = {
  studentId: string;
  name: string;
  /** Replaces the price of the group. It is in the currency of the student, not of the group. */
  personalPrice: { price: number; currency: CurrencyType } | null;
  isArchived: boolean;
};

export type GroupDetailsType = GroupHeaderType & { members: GroupMemberDetailsType[] };
