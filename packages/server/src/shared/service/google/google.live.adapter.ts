import { randomUUID } from "node:crypto";
import { z } from "zod";
import { buildAuthorizationUrl, CALENDAR_SCOPES } from "#src/shared/service/google/google.authorization";
import {
  GoogleAccessLostError,
  type GoogleBusyTimeType,
  GoogleCalendarNotGrantedError,
  type GoogleCalendarType,
  GoogleCalendarUnavailableError,
  type GoogleEventType,
  type GoogleMeetType,
  type GooglePortType,
  GoogleRequestError,
} from "#src/shared/service/google/google.port";

const AUTHORIZATION_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const OAUTH_URL = "https://oauth2.googleapis.com";
const CALENDAR_URL = "https://www.googleapis.com/calendar/v3";
const REQUEST_TIMEOUT_MS = 15_000;
const EXPIRY_MARGIN_MS = 60_000;
const UROKO_PROPERTY = "uroko";
const NO_ACCESS_REASONS = ["forbidden", "requiredAccessLevel"];

const oauthErrorSchema = z.object({ error: z.string() }).transform(({ error }) => error);
const apiErrorSchema = z
  .object({ error: z.object({ errors: z.array(z.object({ reason: z.string() })).min(1) }) })
  .transform(({ error }) => error.errors[0]?.reason ?? "unknown");
const errorReasonSchema = z.union([oauthErrorSchema, apiErrorSchema]).catch("unknown");

const accessSchema = z.object({ access_token: z.string(), expires_in: z.number() });
const grantSchema = accessSchema.extend({
  refresh_token: z.string().optional(),
  scope: z.string(),
  id_token: z.string(),
});
const idTokenSchema = z.object({
  sub: z.string(),
  email: z.string(),
  email_verified: z.boolean().default(false),
  name: z.string().optional(),
});

const calendarListSchema = z.object({
  nextPageToken: z.string().optional(),
  items: z
    .array(
      z.object({
        id: z.string(),
        summary: z.string().optional(),
        summaryOverride: z.string().optional(),
        primary: z.boolean().default(false),
      }),
    )
    .default([]),
});

const eventSchema = z.object({
  status: z.string().optional(),
  conferenceData: z
    .object({
      createRequest: z.object({ status: z.object({ statusCode: z.string() }).optional() }).optional(),
      conferenceSolution: z.object({ key: z.object({ type: z.string() }) }).optional(),
      entryPoints: z.array(z.object({ entryPointType: z.string(), uri: z.string().optional() })).default([]),
    })
    .optional(),
});
type EventResourceType = z.infer<typeof eventSchema>;

const eventTimeSchema = z.union([z.object({ dateTime: z.string() }), z.object({ date: z.string() })]);
const busyEventSchema = z.object({
  status: z.string().optional(),
  transparency: z.string().optional(),
  start: eventTimeSchema,
  end: eventTimeSchema,
  attendees: z.array(z.object({ self: z.boolean().optional(), responseStatus: z.string().optional() })).default([]),
  extendedProperties: z.object({ private: z.record(z.string(), z.string()).default({}) }).optional(),
});
const eventListSchema = z.object({
  nextPageToken: z.string().optional(),
  timeZone: z.string(),
  items: z.array(busyEventSchema).default([]),
});
// Titles and guests of the user's own events are never requested.
const BUSY_FIELDS =
  "nextPageToken,timeZone,items(status,transparency,start,end,attendees(self,responseStatus),extendedProperties/private)";

type CalendarRequestType = {
  accessToken: string;
  method?: string;
  path: string;
  query?: Record<string, string | string[]>;
  body?: object;
};

async function readFailure(response: Response): Promise<GoogleRequestError> {
  const body: unknown = await response.json().catch(() => null);
  return new GoogleRequestError(response.status, errorReasonSchema.parse(body));
}

function readIdToken(token: string) {
  const payload = token.split(".")[1] ?? "";
  return idTokenSchema.parse(JSON.parse(Buffer.from(payload, "base64url").toString()));
}

function toMeet({ conferenceData }: EventResourceType): GoogleMeetType {
  const creation = conferenceData?.createRequest?.status?.statusCode;
  if (creation === "pending") {
    return { status: "pending" };
  }
  const url = conferenceData?.entryPoints.find(({ entryPointType }) => entryPointType === "video")?.uri;
  if (url && conferenceData?.conferenceSolution?.key.type === "hangoutsMeet") {
    return { status: "ready", url };
  }
  return { status: creation === "failure" ? "failed" : "none" };
}

function getOffsetMs(instant: number, timeZone: string): number {
  const name = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(instant)
    .find(({ type }) => type === "timeZoneName")?.value;
  const [, sign, hours = 0, minutes = 0] = /GMT([+-])(\d{2}):(\d{2})/.exec(name ?? "") ?? [];
  return (sign === "-" ? -1 : 1) * (Number(hours) * 60 + Number(minutes)) * 60_000;
}

function toInstant(time: z.infer<typeof eventTimeSchema>, timeZone: string): Date {
  if ("dateTime" in time) {
    return new Date(time.dateTime);
  }
  const utcMidnight = Date.parse(`${time.date}T00:00:00Z`);
  const estimate = utcMidnight - getOffsetMs(utcMidnight, timeZone);
  return new Date(utcMidnight - getOffsetMs(estimate, timeZone));
}

export function createLiveGoogle({
  clientId,
  clientSecret,
  fetch = globalThis.fetch,
}: {
  clientId: string;
  clientSecret: string;
  fetch?: typeof globalThis.fetch;
}): GooglePortType {
  const postOauth = (path: string, params: Record<string, string>) =>
    fetch(`${OAUTH_URL}/${path}`, {
      method: "POST",
      body: new URLSearchParams(params),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

  async function requestToken(params: Record<string, string>): Promise<unknown> {
    const response = await postOauth("token", { client_id: clientId, client_secret: clientSecret, ...params });
    if (!response.ok) {
      throw await readFailure(response);
    }
    return response.json();
  }

  async function requestCalendar({ accessToken, method = "GET", path, query = {}, body }: CalendarRequestType) {
    const url = new URL(`${CALENDAR_URL}${path}`);
    for (const [name, value] of Object.entries(query)) {
      [value].flat().forEach((item) => url.searchParams.append(name, item));
    }
    const response = await fetch(url, {
      method,
      headers: { authorization: `Bearer ${accessToken}`, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : null,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.ok) {
      return response.status === 204 ? null : await response.json();
    }

    const failure = await readFailure(response);
    if (failure.status === 401 || (failure.status === 403 && failure.reason === "insufficientPermissions")) {
      throw new GoogleAccessLostError();
    }
    if (failure.status === 403 && NO_ACCESS_REASONS.includes(failure.reason)) {
      throw new GoogleCalendarUnavailableError();
    }
    throw failure;
  }

  async function* readPages<PageType extends { nextPageToken?: string | undefined }>(
    request: CalendarRequestType,
    schema: z.ZodType<PageType>,
  ): AsyncGenerator<PageType> {
    let pageToken: string | undefined;
    do {
      const query = { ...request.query, ...(pageToken ? { pageToken } : {}) };
      const page = schema.parse(await requestCalendar({ ...request, query }));
      yield page;
      pageToken = page.nextPageToken;
    } while (pageToken);
  }

  const eventsPath = (calendarId: string) => `/calendars/${encodeURIComponent(calendarId)}/events`;
  const eventPath = (calendarId: string, eventId: string) => `${eventsPath(calendarId)}/${encodeURIComponent(eventId)}`;

  async function findEvent(accessToken: string, path: string): Promise<EventResourceType | null> {
    try {
      return eventSchema.parse(await requestCalendar({ accessToken, path }));
    } catch (error) {
      if (hasStatus(error, 404, 410)) {
        return null;
      }
      throw error;
    }
  }

  async function writeEvent(
    request: CalendarRequestType & { body: object },
    shouldCreateMeet: boolean,
  ): Promise<EventResourceType> {
    const send = async (conference: object) =>
      eventSchema.parse(
        await requestCalendar({
          ...request,
          query: { conferenceDataVersion: "1" },
          body: { ...request.body, ...conference },
        }),
      );
    if (!shouldCreateMeet) {
      return send({});
    }

    const createRequest = { requestId: randomUUID(), conferenceSolutionKey: { type: "hangoutsMeet" } };
    try {
      return await send({ conferenceData: { createRequest } });
    } catch (error) {
      // A calendar where the administrator turned Meet off refuses the whole event.
      if (!hasStatus(error, 400)) {
        throw error;
      }
      const saved = await send({});
      return { ...saved, conferenceData: { createRequest: { status: { statusCode: "failure" } }, entryPoints: [] } };
    }
  }

  async function createEvent(
    accessToken: string,
    calendarId: string,
    event: GoogleEventType,
  ): Promise<EventResourceType | null> {
    const body = { id: event.id, ...toResource(event) };
    try {
      return await writeEvent(
        { accessToken, method: "POST", path: eventsPath(calendarId), body },
        event.shouldCreateMeet,
      );
    } catch (error) {
      if (hasStatus(error, 409)) {
        return null;
      }
      throw hasStatus(error, 404) ? new GoogleCalendarUnavailableError() : error;
    }
  }

  return {
    createAuthorizationUrl: (request) => buildAuthorizationUrl(AUTHORIZATION_URL, { clientId, ...request }),

    exchangeCode: async ({ purpose, code, redirectUri }) => {
      const grant = grantSchema.parse(
        await requestToken({ grant_type: "authorization_code", code, redirect_uri: redirectUri }),
      );
      const granted = grant.scope.split(" ");
      if (purpose === "calendar" && !CALENDAR_SCOPES.every((scope) => granted.includes(scope))) {
        throw new GoogleCalendarNotGrantedError();
      }
      const { sub, email, email_verified: emailVerified, name = email } = readIdToken(grant.id_token);
      return {
        ...toAccess(grant),
        refreshToken: grant.refresh_token ?? null,
        profile: { id: sub, email, emailVerified, name },
      };
    },

    refreshAccess: async (refreshToken) => {
      try {
        const params = { grant_type: "refresh_token", refresh_token: refreshToken };
        return toAccess(accessSchema.parse(await requestToken(params)));
      } catch (error) {
        throw error instanceof GoogleRequestError && error.reason === "invalid_grant"
          ? new GoogleAccessLostError()
          : error;
      }
    },

    revoke: async (refreshToken) => {
      const response = await postOauth("revoke", { token: refreshToken });
      if (response.ok) {
        return;
      }
      const failure = await readFailure(response);
      if (failure.reason !== "invalid_token") {
        throw failure;
      }
    },

    listWritableCalendars: async (accessToken) => {
      const calendars: GoogleCalendarType[] = [];
      const request = { accessToken, path: "/users/me/calendarList", query: { minAccessRole: "owner" } };
      for await (const { items } of readPages(request, calendarListSchema)) {
        for (const { id, summary, summaryOverride, primary } of items) {
          calendars.push({ id, name: summaryOverride ?? summary ?? id, isPrimary: primary });
        }
      }
      return calendars;
    },

    saveEvent: async ({ accessToken, calendarId, event }) => {
      const path = eventPath(calendarId, event.id);
      const found = await findEvent(accessToken, path);
      const created = found ? null : await createEvent(accessToken, calendarId, event);
      if (created) {
        return toMeet(created);
      }

      const current = found ?? (await findEvent(accessToken, path));
      if (!current) {
        throw new GoogleRequestError(409, "duplicate");
      }
      const hasMeet = ["ready", "pending"].includes(toMeet(current).status);
      const body = toResource(event);
      return toMeet(await writeEvent({ accessToken, method: "PATCH", path, body }, event.shouldCreateMeet && !hasMeet));
    },

    getMeet: async ({ accessToken, calendarId, eventId }) => {
      const event = await findEvent(accessToken, eventPath(calendarId, eventId));
      return event && event.status !== "cancelled" ? toMeet(event) : { status: "none" };
    },

    deleteEvent: async ({ accessToken, calendarId, eventId }) => {
      try {
        await requestCalendar({ accessToken, method: "DELETE", path: eventPath(calendarId, eventId) });
      } catch (error) {
        if (!hasStatus(error, 404, 410)) {
          throw error;
        }
      }
    },

    listExternalBusyTimes: async ({ accessToken, calendarId, from, to }) => {
      const busyTimes: GoogleBusyTimeType[] = [];
      const query = {
        timeMin: from.toISOString(),
        timeMax: to.toISOString(),
        singleEvents: "true",
        maxResults: "2500",
        eventTypes: ["default", "focusTime", "fromGmail", "outOfOffice"],
        fields: BUSY_FIELDS,
      };
      try {
        const pages = readPages({ accessToken, path: eventsPath(calendarId), query }, eventListSchema);
        for await (const { items, timeZone } of pages) {
          for (const { start, end } of items.filter(isExternalAndBusy)) {
            busyTimes.push({ startsAt: toInstant(start, timeZone), endsAt: toInstant(end, timeZone) });
          }
        }
        return busyTimes;
      } catch (error) {
        throw hasStatus(error, 404) ? new GoogleCalendarUnavailableError() : error;
      }
    },
  };
}

function hasStatus(error: unknown, ...statuses: number[]): boolean {
  return error instanceof GoogleRequestError && statuses.includes(error.status);
}

function toAccess({ access_token: accessToken, expires_in: expiresIn }: z.infer<typeof accessSchema>) {
  return { accessToken, expiresAt: new Date(Date.now() + expiresIn * 1000 - EXPIRY_MARGIN_MS) };
}

function toResource({ title, description, startsAt, endsAt, timeZone }: GoogleEventType) {
  // `date: null` turns an event that the user made all-day back into a timed one.
  const toTime = (time: Date) => ({ dateTime: time.toISOString(), date: null, timeZone });
  return {
    summary: title,
    description,
    start: toTime(startsAt),
    end: toTime(endsAt),
    // Brings back an event that the user deleted in Google.
    status: "confirmed",
    extendedProperties: { private: { [UROKO_PROPERTY]: "lesson" } },
  };
}

function isExternalAndBusy(event: z.infer<typeof busyEventSchema>): boolean {
  const isDeclined = event.attendees.some(({ self, responseStatus }) => self && responseStatus === "declined");
  const isOurs = event.extendedProperties?.private[UROKO_PROPERTY] !== undefined;
  return event.status !== "cancelled" && event.transparency !== "transparent" && !isDeclined && !isOurs;
}
