import type { CurrencyType } from "@workspace/contract/shared/currency.schema";

export const StudentAccess = { Active: "active", Archived: "archived", Disconnected: "disconnected" } as const;
export type StudentAccessType = (typeof StudentAccess)[keyof typeof StudentAccess];

export type StudentCardType = {
  id: string;
  tutorId: string;
  userId: string | null;
  name: string;
  lessonPrice: number | null;
  currency: CurrencyType;
  archivedAt: Date | null;
  disconnectedAt: Date | null;
};

export type StudentRelationType = Omit<StudentCardType, "archivedAt" | "disconnectedAt"> & {
  /** What the student may open. */
  access: StudentAccessType;
  /** What the tutor sees: a disconnected student can be in the archive or not. */
  isArchived: boolean;
};

function getAccess({ archivedAt, disconnectedAt }: StudentCardType): StudentAccessType {
  if (disconnectedAt) {
    return StudentAccess.Disconnected;
  }
  return archivedAt ? StudentAccess.Archived : StudentAccess.Active;
}

export function toRelation(card: StudentCardType): StudentRelationType {
  const { archivedAt, disconnectedAt: _, ...relation } = card;
  return { ...relation, access: getAccess(card), isArchived: archivedAt !== null };
}
