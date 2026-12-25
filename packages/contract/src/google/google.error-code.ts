export const GoogleErrorCode = {
  NotConnected: "GOOGLE_NOT_CONNECTED",
  ReconnectNeeded: "GOOGLE_RECONNECT_NEEDED",
  CalendarNotFound: "GOOGLE_CALENDAR_NOT_FOUND",
  OnlyOwner: "GOOGLE_ONLY_OWNER",
} as const;
export type GoogleErrorCodeType = (typeof GoogleErrorCode)[keyof typeof GoogleErrorCode];
