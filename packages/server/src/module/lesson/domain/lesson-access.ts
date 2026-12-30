import {
  LessonAccess,
  type LessonAccessType,
  type LessonFormatType,
  type LessonStatusType,
} from "@workspace/contract/lesson/lesson.schema";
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
  seriesId: string | null;
  cancelReason: string | null;
  summary: string | null;
  participants: LessonParticipantDetailsType[];
};

export type OpenedLessonType = {
  lesson: LessonDetailsType;
  access: LessonAccessType;
  studentId: string | null;
};

export const canOpenMaterials = (opened: OpenedLessonType | null): opened is OpenedLessonType =>
  opened !== null && opened.access !== LessonAccess.History;
