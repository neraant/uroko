import type { LessonFormatType, LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import type { SyncedLessonType } from "#src/module/google/domain/lesson-event";
import type { GoogleConnectionType, NewGoogleConnectionType } from "#src/module/google/domain/google-connection.entity";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";
import type { GoogleAccessType } from "#src/shared/service/google/google.port";

export const GoogleJobKind = {
  SyncAll: "google.syncAll",
  SyncLesson: "google.syncLesson",
  Revoke: "google.revoke",
} as const;

export type RevokeDataType = { userId: string; email: string; grantId: string };

export const toRevokeData = ({ userId, email, grantId }: GoogleConnectionType): RevokeDataType => ({
  userId,
  email,
  grantId,
});

export type GoogleConnectionRepositoryType = {
  find: (userId: string) => Promise<GoogleConnectionType | null>;
  readRefreshToken: (userId: string, grantId: string) => string | null;
  save: (connection: NewGoogleConnectionType) => Promise<void>;
  saveAccess: (connection: GoogleConnectionType, access: GoogleAccessType) => Promise<void>;
  markReconnectNeeded: (connection: GoogleConnectionType) => Promise<void>;
  setCalendar: (connection: GoogleConnectionType, calendarId: string) => Promise<boolean>;
  clearCalendar: (connection: GoogleConnectionType) => Promise<void>;
  delete: (userId: string) => Promise<void>;
};

export type GoogleModulesPortType = {
  lessons: {
    find: (id: string) => Promise<LessonDetailsType | null>;
    listNotEndedIds: (tutorId: string) => Promise<string[]>;
  };
  students: { listOfTutor: (tutorId: string, ids: string[]) => Promise<{ name: string }[]> };
  groups: { listNames: (ids: string[]) => Promise<Map<string, string>> };
  profiles: { findPreferences: (userId: string) => Promise<{ timeZone: string | null } | null> };
};

type LessonDetailsType = Pick<SyncedLessonType, "id" | "tutorId" | "topic" | "startsAt" | "endsAt" | "meetUrl"> & {
  studentId: string | null;
  groupId: string | null;
  format: LessonFormatType;
  status: LessonStatusType;
};

export type NewGoogleEventType = { tutorId: string; lessonId: string; calendarId: string; eventId: string };

export type GoogleEventRowType = { id: string; calendarId: string; eventId: string };

export type GoogleEventRepositoryType = {
  listWithoutLesson: (tutorId: string, limit: number) => Promise<GoogleEventRowType[]>;
  delete: (id: string) => Promise<void>;
  findByLesson: (lessonId: string) => Promise<GoogleEventRowType | null>;
  listLessons: (tutorId: string) => Promise<{ lessonId: string; isSynced: boolean }[]>;
  put: (event: NewGoogleEventType) => Promise<void>;
  markSynced: (lessonId: string, calendarId: string) => Promise<void>;
  deleteByLesson: (lessonId: string) => Promise<void>;
  forgetOtherCalendars: (tutorId: string, calendarIds: string[]) => Promise<void>;
  markAllUnsynced: (tutorId: string) => Promise<void>;
};

export type GoogleTransactionType = <T>(
  work: (repos: {
    connections: GoogleConnectionRepositoryType;
    events: GoogleEventRepositoryType;
    outbox: OutboxPortType;
  }) => Promise<T>,
) => Promise<T>;

export type ConnectStateType = {
  create: (userId: string) => string;
  readUserId: (state: string) => string | null;
};
