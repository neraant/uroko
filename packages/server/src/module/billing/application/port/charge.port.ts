import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { ChargeType, LessonChargeType } from "#src/module/billing/domain/charge.entity";

export type ChargeRepositoryType = {
  insert(charge: ChargeType): Promise<void>;
  update(charge: ChargeType): Promise<boolean>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<ChargeType | null>;
  listByStudent(studentId: string): Promise<ChargeType[]>;
  saveLessonCharges(charges: LessonChargeType[]): Promise<void>;
  deleteLessonChargesExcept(lessonId: string, studentIds: string[]): Promise<void>;
};

export type FindOwnStudentType = (scope: ScopeType, studentId: string) => Promise<{ currency: CurrencyType } | null>;

export type ChargeStudentLockType = {
  findForUpdate(studentId: string): Promise<{ tutorId: string; currency: CurrencyType } | null>;
};

export type ChargeTransactionType = <T>(
  work: (repos: { charges: ChargeRepositoryType; students: ChargeStudentLockType }) => Promise<T>,
) => Promise<T>;

type LessonDiscountType = { lessonId: string; studentId: string; discount: number };

export type SetLessonDiscountType = (
  scope: ScopeType,
  discount: LessonDiscountType,
) => Promise<"saved" | "too_large" | "not_found">;
