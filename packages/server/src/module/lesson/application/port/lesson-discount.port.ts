import type { AppEventType } from "#src/shared/event/app.event";

export type ParticipantDiscountType = { lessonId: string; studentId: string; discount: number };

export type ParticipantOfTutorType = { tutorId: string; lessonId: string; studentId: string };

export type LessonDiscountRepositoryType = {
  lockLessonAndFindPrice(participant: ParticipantOfTutorType): Promise<number | null>;
  saveDiscount(discount: ParticipantDiscountType): Promise<void>;
};

export type LessonDiscountTransactionType = <T>(
  work: (deps: {
    lessons: LessonDiscountRepositoryType;
    publish: (event: AppEventType<"lesson.corrected">) => Promise<void>;
  }) => Promise<T>,
) => Promise<T>;
