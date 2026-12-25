import type { CurrencyType } from "@workspace/contract/shared/currency.schema";

export type StudentType = {
  id: string;
  tutorId: string;
  userId: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string | null;
  level: string | null;
  goal: string | null;
  lessonPrice: number | null;
  currency: CurrencyType;
  payerName: string | null;
  payerEmail: string | null;
  payerPhone: string | null;
  notes: string | null;
  archivedAt: Date | null;
  disconnectedAt: Date | null;
  createdAt: Date;
};
