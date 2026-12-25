import type { GoogleConnectionType, NewGoogleConnectionType } from "#src/module/google/domain/google-connection.entity";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";
import type { GoogleAccessType } from "#src/shared/service/google/google.port";

export const GoogleJobKind = { SyncAll: "google.syncAll" } as const;

export type GoogleConnectionRepositoryType = {
  find: (userId: string) => Promise<GoogleConnectionType | null>;
  save: (connection: NewGoogleConnectionType) => Promise<void>;
  saveAccess: (connection: GoogleConnectionType, access: GoogleAccessType) => Promise<void>;
  markReconnectNeeded: (connection: GoogleConnectionType) => Promise<void>;
  setCalendar: (connection: GoogleConnectionType, calendarId: string) => Promise<boolean>;
  delete: (userId: string) => Promise<void>;
};

export type GoogleEventRepositoryType = {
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
