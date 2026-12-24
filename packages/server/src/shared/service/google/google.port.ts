export type GooglePurposeType = "sign-in" | "calendar";

export type GoogleProfileType = { id: string; email: string; emailVerified: boolean; name: string };

export type GoogleAccessType = { accessToken: string; expiresAt: Date };

export type GoogleGrantType = GoogleAccessType & {
  refreshToken: string | null;
  profile: GoogleProfileType;
};

export type GoogleCalendarType = { id: string; name: string; isPrimary: boolean };

export type GoogleEventType = {
  id: string;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  timeZone: string;
  shouldCreateMeet: boolean;
};

/** Google creates a meeting asynchronously: ask `getMeet` again while it is pending.
 * `none` also stands for an event or a calendar that no longer exists. */
export type GoogleMeetType = { status: "none" | "pending" | "failed" } | { status: "ready"; url: string };

export type GoogleBusyTimeType = { startsAt: Date; endsAt: Date };

type CalendarAccessType = { accessToken: string; calendarId: string };

export class GoogleAccessLostError extends Error {
  constructor() {
    super("Access to Google is lost");
    this.name = "GoogleAccessLostError";
  }
}

export class GoogleCalendarNotGrantedError extends Error {
  constructor() {
    super("The user did not allow access to Google Calendar");
    this.name = "GoogleCalendarNotGrantedError";
  }
}

export class GoogleCalendarUnavailableError extends Error {
  constructor() {
    super("The Google calendar was deleted or is closed for writing");
    this.name = "GoogleCalendarUnavailableError";
  }
}

export class GoogleRequestError extends Error {
  constructor(
    readonly status: number,
    readonly reason: string,
  ) {
    super(`Google answered ${status}: ${reason}`);
    this.name = "GoogleRequestError";
  }
}

export type GooglePortType = {
  createAuthorizationUrl: (request: { purpose: GooglePurposeType; state: string; redirectUri: string }) => string;
  exchangeCode: (request: {
    purpose: GooglePurposeType;
    code: string;
    redirectUri: string;
  }) => Promise<GoogleGrantType>;
  refreshAccess: (refreshToken: string) => Promise<GoogleAccessType>;
  revoke: (refreshToken: string) => Promise<void>;

  listWritableCalendars: (accessToken: string) => Promise<GoogleCalendarType[]>;
  saveEvent: (request: CalendarAccessType & { event: GoogleEventType }) => Promise<GoogleMeetType>;
  getMeet: (request: CalendarAccessType & { eventId: string }) => Promise<GoogleMeetType>;
  deleteEvent: (request: CalendarAccessType & { eventId: string }) => Promise<void>;
  listExternalBusyTimes: (request: CalendarAccessType & { from: Date; to: Date }) => Promise<GoogleBusyTimeType[]>;
};
