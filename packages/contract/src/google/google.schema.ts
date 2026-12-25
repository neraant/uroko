export const GoogleConnectionStatus = { Active: "active", ReconnectNeeded: "reconnect_needed" } as const;
export type GoogleConnectionStatusType = (typeof GoogleConnectionStatus)[keyof typeof GoogleConnectionStatus];

export const GoogleConnectResult = {
  Connected: "connected",
  Denied: "denied",
  NotGranted: "not-granted",
  Failed: "failed",
} as const;
export type GoogleConnectResultType = (typeof GoogleConnectResult)[keyof typeof GoogleConnectResult];

export type GoogleConnectionDtoType = {
  email: string;
  status: GoogleConnectionStatusType;
  calendarId: string | null;
};

export type GoogleCalendarDtoType = { id: string; name: string; isPrimary: boolean };

export type ChooseGoogleCalendarInputType = { calendarId: string };
