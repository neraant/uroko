import {
  LessonFormat,
  type LessonFormatType,
  LessonStatus,
  type LessonStatusType,
  MAX_CALL_STUDENTS,
} from "@workspace/contract/lesson/lesson.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import { LessonErrors } from "#src/module/lesson/domain/lesson.error";

const MINUTE_MS = 60_000;

export type MoneyType = { price: number; currency: CurrencyType };

export type LessonMemberType = { studentId: string; personalPrice: MoneyType | null };

export type LessonAudienceType =
  { studentId: string; groupId: null } | { studentId: null; groupId: string; members: LessonMemberType[] };

export type LessonParticipantType = MoneyType & { studentId: string };

export type LessonType = {
  id: string;
  tutorId: string;
  studentId: string | null;
  groupId: string | null;
  startsAt: Date;
  endsAt: Date;
  format: LessonFormatType;
  status: LessonStatusType;
  participants: LessonParticipantType[];
};

type NewLessonType = {
  id: string;
  tutorId: string;
  audience: LessonAudienceType;
  startsAt: Date;
  durationMinutes: number;
  format: LessonFormatType;
  basePrice: MoneyType;
};

export function assertFitsFormat(format: LessonFormatType, studentCount: number): void {
  if (format === LessonFormat.Uroko && studentCount > MAX_CALL_STUDENTS) {
    throw LessonErrors.groupTooLarge();
  }
}

export const getEndsAt = (startsAt: Date, durationMinutes: number): Date =>
  new Date(startsAt.getTime() + durationMinutes * MINUTE_MS);

function fixPrices(audience: LessonAudienceType, basePrice: MoneyType): LessonParticipantType[] {
  if (audience.groupId === null) {
    return [{ studentId: audience.studentId, ...basePrice }];
  }
  return audience.members.map(({ studentId, personalPrice }) => ({ studentId, ...(personalPrice ?? basePrice) }));
}

export function createLesson({ audience, basePrice, durationMinutes, ...lesson }: NewLessonType): LessonType {
  const participants = fixPrices(audience, basePrice);
  if (participants.length === 0) {
    throw LessonErrors.groupEmpty();
  }
  assertFitsFormat(lesson.format, participants.length);

  return {
    ...lesson,
    studentId: audience.studentId,
    groupId: audience.groupId,
    endsAt: getEndsAt(lesson.startsAt, durationMinutes),
    status: LessonStatus.Scheduled,
    participants,
  };
}
