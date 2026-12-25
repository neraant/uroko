import type { LessonAccessType, LessonFormatType, LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";

export type LessonParticipantDetailsType = {
  studentId: string;
  price: number;
  discount: number;
  currency: CurrencyType;
  isPresent: boolean;
  isCharged: boolean;
};

export type LessonDetailsType = {
  id: string;
  tutorId: string;
  studentId: string | null;
  groupId: string | null;
  startsAt: Date;
  endsAt: Date;
  format: LessonFormatType;
  status: LessonStatusType;
  topic: string | null;
  meetUrl: string | null;
  participants: LessonParticipantDetailsType[];
};

export type OpenedLessonType = {
  lesson: LessonDetailsType;
  access: LessonAccessType;
  /** The student who opened the lesson, `null` for its tutor. */
  studentId: string | null;
};
