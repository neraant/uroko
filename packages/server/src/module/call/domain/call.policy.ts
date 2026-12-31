import { UserRole, type UserRoleType } from "@workspace/contract/auth/auth.schema";
import { CallStatus, type CallStatusType } from "@workspace/contract/call/call.schema";
import {
  LessonFormat,
  type LessonFormatType,
  LessonStatus,
  type LessonStatusType,
} from "@workspace/contract/lesson/lesson.schema";
import type { WorkspaceType } from "@workspace/contract/shared/scope.schema";

const OPENS_BEFORE_START_MS = 10 * 60_000;

/** 10 people and an admin. */
export const MAX_PARTICIPANTS = 11;
export const EMPTY_ROOM_TIMEOUT_SECONDS = 600;
export const TOKEN_LIFETIME_SECONDS = 600;
const TUTOR_ABSENCE_LIMIT_MS = 10 * 60_000;

export type CallLessonType = {
  id: string;
  tutorId: string;
  startsAt: Date;
  endsAt: Date;
  format: LessonFormatType;
  meetUrl: string | null;
  status: LessonStatusType;
  topic: string | null;
};

export type CallSessionType = {
  id: string;
  lessonId: string;
  tutorId: string;
  startedAt: Date;
  tutorAwaySince: Date | null;
  endedAt: Date | null;
};

type CallStateType = {
  lesson: CallLessonType;
  role: UserRoleType;
  lastSession: Pick<CallSessionType, "endedAt"> | null;
  isRemoved: boolean;
  now: Date;
};

export const getOpensAt = ({ startsAt }: CallLessonType): Date => new Date(startsAt.getTime() - OPENS_BEFORE_START_MS);

export const canModerate = ({ tutorId }: CallLessonType, { userId, role }: WorkspaceType): boolean =>
  role === UserRole.Admin || userId === tutorId;

export const getClosesAt = (tutorAwaySince: Date): Date => new Date(tutorAwaySince.getTime() + TUTOR_ABSENCE_LIMIT_MS);

export function getAnnouncedClosing({ startedAt, tutorAwaySince }: CallSessionType): Date | null {
  return tutorAwaySince && tutorAwaySince > startedAt ? getClosesAt(tutorAwaySince) : null;
}

export function getCallStatus({ lesson, role, lastSession, isRemoved, now }: CallStateType): CallStatusType {
  if (lesson.status === LessonStatus.Cancelled) {
    return CallStatus.Cancelled;
  }
  if (lesson.format === LessonFormat.InPerson) {
    return CallStatus.InPerson;
  }
  const isOver = lesson.status === LessonStatus.Completed || now >= lesson.endsAt;
  if (lesson.format === LessonFormat.Meet) {
    return isOver ? CallStatus.Ended : CallStatus.Meet;
  }
  if (role === UserRole.Student && now < getOpensAt(lesson)) {
    return CallStatus.Early;
  }
  if (lastSession && !lastSession.endedAt) {
    return isRemoved ? CallStatus.Removed : CallStatus.Open;
  }
  if (isOver) {
    return CallStatus.Ended;
  }
  if (role === UserRole.Tutor) {
    return CallStatus.Open;
  }
  const wasHeld = Boolean(lastSession?.endedAt && lastSession.endedAt >= lesson.startsAt);
  return wasHeld ? CallStatus.Ended : CallStatus.Waiting;
}
