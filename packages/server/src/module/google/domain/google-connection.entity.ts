import { GoogleConnectionStatus, type GoogleConnectionStatusType } from "@workspace/contract/google/google.schema";
import type { GoogleAccessType, GoogleCalendarType } from "#src/shared/service/google/google.port";

export type NewGoogleConnectionType = {
  userId: string;
  email: string;
  refreshToken: string;
  access: GoogleAccessType;
  calendarId: string | null;
};

export type GoogleConnectionType = NewGoogleConnectionType & {
  grantId: string;
  status: GoogleConnectionStatusType;
};

export type SyncingConnectionType = GoogleConnectionType & { calendarId: string };

export const isSyncing = (connection: GoogleConnectionType): connection is SyncingConnectionType =>
  connection.status === GoogleConnectionStatus.Active && connection.calendarId !== null;

export function pickCalendar(calendars: GoogleCalendarType[], currentId: string | null | undefined): string | null {
  const calendar = calendars.find(({ id }) => id === currentId) ?? calendars.find(({ isPrimary }) => isPrimary);
  return calendar?.id ?? null;
}
