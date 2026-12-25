import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { ChargeType, LessonChargeType } from "#src/module/billing/domain/charge.entity";

export type ChargeRepositoryType = {
  insert(charge: ChargeType): Promise<void>;
  update(charge: ChargeType): Promise<void>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<ChargeType | null>;
  listByStudent(studentId: string): Promise<ChargeType[]>;
  saveLessonCharges(charges: LessonChargeType[]): Promise<void>;
  deleteLessonChargesExcept(lessonId: string, studentIds: string[]): Promise<void>;
};

/** Answers only for a student of the open workspace. */
export type FindStudentType = (scope: ScopeType, studentId: string) => Promise<{ currency: CurrencyType } | null>;

type LessonDiscountType = { lessonId: string; studentId: string; discount: number };

/** Saves the discount in the lesson, which recalculates the charge. False if the lesson price is lower. */
export type SetLessonDiscountType = (scope: ScopeType, discount: LessonDiscountType) => Promise<boolean>;
