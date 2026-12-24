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

export const RelationState = { Active: "active", Archived: "archived", Disconnected: "disconnected" } as const;
export type RelationStateType = (typeof RelationState)[keyof typeof RelationState];

export type StudentRelationType = Pick<StudentType, "tutorId" | "userId" | "name" | "lessonPrice" | "currency"> & {
  studentId: string;
  state: RelationStateType;
};

export function getRelationState({
  disconnectedAt,
  archivedAt,
}: Pick<StudentType, "disconnectedAt" | "archivedAt">): RelationStateType {
  if (disconnectedAt) {
    return RelationState.Disconnected;
  }
  return archivedAt ? RelationState.Archived : RelationState.Active;
}
