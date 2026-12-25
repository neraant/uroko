import type { AppEventType } from "#src/shared/event/app.event";

export type ParticipantDiscountType = { lessonId: string; studentId: string; discount: number };

export type LessonDiscountRepositoryType = {
  lockOfTutor(lessonId: string, tutorId: string): Promise<boolean>;
  /** False if the student is not in the lesson or the price is lower than the discount. */
  saveDiscount(discount: ParticipantDiscountType): Promise<boolean>;
};

export type LessonDiscountTransactionType = <T>(
  work: (deps: {
    lessons: LessonDiscountRepositoryType;
    publish: (event: AppEventType<"lesson.corrected">) => Promise<void>;
  }) => Promise<T>,
) => Promise<T>;
