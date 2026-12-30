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

export type CallLessonType = {
  id: string;
  tutorId: string;
  startsAt: Date;
  endsAt: Date;
  format: LessonFormatType;
  status: LessonStatusType;
  topic: string | null;
};

type CallStateType = {
  lesson: CallLessonType;
  role: UserRoleType;
  isStarted: boolean;
  isRemoved: boolean;
  now: Date;
};

export const getOpensAt = ({ startsAt }: CallLessonType): Date => new Date(startsAt.getTime() - OPENS_BEFORE_START_MS);

export const canModerate = ({ tutorId }: CallLessonType, { userId, role }: WorkspaceType): boolean =>
  role === UserRole.Admin || userId === tutorId;

export function getCallStatus({ lesson, role, isStarted, isRemoved, now }: CallStateType): CallStatusType {
  if (lesson.format !== LessonFormat.Uroko) {
    return CallStatus.Elsewhere;
  }
  if (lesson.status === LessonStatus.Cancelled) {
    return CallStatus.Cancelled;
  }
  if (role === UserRole.Student && now < getOpensAt(lesson)) {
    return CallStatus.Early;
  }
  if (isStarted) {
    return isRemoved ? CallStatus.Removed : CallStatus.Open;
  }
  if (lesson.status === LessonStatus.Completed || now >= lesson.endsAt) {
    return CallStatus.Ended;
  }
  return role === UserRole.Tutor ? CallStatus.Open : CallStatus.Waiting;
}
