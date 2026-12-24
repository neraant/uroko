import type { LessonChargeType } from "#src/module/billing/domain/charge.entity";

export type ChargeRepositoryType = {
  saveLessonCharges(charges: LessonChargeType[]): Promise<void>;
  deleteLessonChargesExcept(lessonId: string, studentIds: string[]): Promise<void>;
  listByLesson(lessonId: string): Promise<LessonChargeType[]>;
};
