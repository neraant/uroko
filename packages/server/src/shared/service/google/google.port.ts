export type GooglePurposeType = "sign-in" | "calendar";

export type GoogleProfileType = { id: string; email: string; emailVerified: boolean; name: string };

export type GoogleAccessType = { accessToken: string; expiresAt: Date };

export type GoogleGrantType = GoogleAccessType & {
  /** Google returns it only for the `calendar` purpose. */
  refreshToken: string | null;
  profile: GoogleProfileType;
};

export type GoogleCalendarType = { id: string; name: string; isPrimary: boolean };

export type GoogleEventType = {
  /** Our own ID, lowercase hex: saving the same ID again updates the event. */
  id: string;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  timeZone: string;
  /** Asks Google to create a Meet meeting. An existing meeting of the event is kept. */
  hasMeet: boolean;
};

/** Google creates a meeting asynchronously: ask `getMeet` again while it is pending. */
export type GoogleMeetType = { status: "none" | "pending" | "failed" } | { status: "ready"; url: string };

export type GoogleBusyTimeType = { startsAt: Date; endsAt: Date };

type CalendarAccessType = { accessToken: string; calendarId: string };

/** The user revoked access or the token expired for good: only connecting again helps. */
export class GoogleAccessLostError extends Error {
  constructor() {
    super("Access to Google is lost");
    this.name = "GoogleAccessLostError";
  }
}

export type GooglePortType = {
  createAuthorizationUrl: (request: { purpose: GooglePurposeType; state: string; redirectUri: string }) => string;
  exchangeCode: (request: { code: string; redirectUri: string }) => Promise<GoogleGrantType>;
  refreshAccess: (refreshToken: string) => Promise<GoogleAccessType>;
  revoke: (refreshToken: string) => Promise<void>;

  /** Only calendars where events can be written. */
  listCalendars: (accessToken: string) => Promise<GoogleCalendarType[]>;
  saveEvent: (request: CalendarAccessType & { event: GoogleEventType }) => Promise<GoogleMeetType>;
  getMeet: (request: CalendarAccessType & { eventId: string }) => Promise<GoogleMeetType>;
  /** A missing event is not an error. */
  deleteEvent: (request: CalendarAccessType & { eventId: string }) => Promise<void>;
  /** Leaves out the events that Uroko created. */
  listBusyTimes: (request: CalendarAccessType & { from: Date; to: Date }) => Promise<GoogleBusyTimeType[]>;
};
