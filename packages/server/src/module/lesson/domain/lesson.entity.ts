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

export type PlaceType = { format: LessonFormatType; meetUrl: string | null };

export type LessonType = PlaceType & {
  id: string;
  tutorId: string;
  studentId: string | null;
  groupId: string | null;
  startsAt: Date;
  endsAt: Date;
  status: LessonStatusType;
  participants: LessonParticipantType[];
};

type NewLessonType = PlaceType & {
  id: string;
  tutorId: string;
  audience: LessonAudienceType;
  startsAt: Date;
  durationMinutes: number;
  basePrice: MoneyType;
};

export function assertFitsFormat(format: LessonFormatType, studentCount: number): void {
  if (format === LessonFormat.Uroko && studentCount > MAX_CALL_STUDENTS) {
    throw LessonErrors.groupTooLarge();
  }
}

export const fixPlace = ({ format, meetUrl }: PlaceType): PlaceType => ({
  format,
  meetUrl: format === LessonFormat.Meet ? meetUrl : null,
});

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
    ...fixPlace(lesson),
    studentId: audience.studentId,
    groupId: audience.groupId,
    endsAt: getEndsAt(lesson.startsAt, durationMinutes),
    status: LessonStatus.Scheduled,
    participants,
  };
}
