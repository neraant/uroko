import { beforeEach, describe, expect, it } from "vitest";
import { createLiveGoogle } from "#src/shared/service/google/google.live.adapter";
import {
  GoogleAccessLostError,
  GoogleCalendarNotGrantedError,
  GoogleCalendarUnavailableError,
  GoogleRequestError,
} from "#src/shared/service/google/google.port";

const SCOPES =
  "openid https://www.googleapis.com/auth/calendar.events.owned https://www.googleapis.com/auth/calendar.calendarlist.readonly";
const MEET = {
  conferenceSolution: { key: { type: "hangoutsMeet" } },
  entryPoints: [{ entryPointType: "video", uri: "https://meet.google.com/abc" }],
};
const PENDING = { createRequest: { status: { statusCode: "pending" } } };
const EVENT = {
  id: "0a1b2c",
  title: "Lesson",
  description: "",
  startsAt: new Date("2027-01-10T10:00:00Z"),
  endsAt: new Date("2027-01-10T11:00:00Z"),
  timeZone: "Europe/Warsaw",
  shouldCreateMeet: true,
};
const TARGET = { accessToken: "access", calendarId: "ada@example.com" };

const apiError = (status: number, reason: string) =>
  Response.json({ error: { code: status, message: "", errors: [{ reason }] } }, { status });
const oauthError = (error: string) => Response.json({ error }, { status: 400 });

describe("live Google", () => {
  let answers: Response[];
  let requests: { method: string; url: URL; body: string }[];

  beforeEach(() => {
    answers = [];
    requests = [];
  });

  const google = createLiveGoogle({
    clientId: "client",
    clientSecret: "secret",
    fetch: async (input, init) => {
      const request = new Request(input, init);
      requests.push({ method: request.method, url: new URL(request.url), body: await request.text() });
      const answer = answers.shift();
      if (!answer) {
        throw new Error(`Unexpected request: ${request.method} ${request.url}`);
      }
      return answer;
    },
  });

  const listMethods = () => requests.map(({ method }) => method);
  const readBody = (index: number) => JSON.parse(requests[index]?.body ?? "") as Record<string, unknown>;

  function answerGrant(scope: string) {
    const claims = { sub: "42", email: "ada@example.com", email_verified: true };
    const idToken = `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.s`;
    answers.push(Response.json({ access_token: "a", expires_in: 3600, refresh_token: "r", scope, id_token: idToken }));
  }

  it("connects a calendar only when every calendar permission was given", async () => {
    const request = { purpose: "calendar", code: "c", redirectUri: "http://localhost:3000/callback" } as const;
    answerGrant(SCOPES);
    expect(await google.exchangeCode(request)).toMatchObject({
      refreshToken: "r",
      profile: { id: "42", email: "ada@example.com", emailVerified: true, name: "ada@example.com" },
    });

    answerGrant("openid https://www.googleapis.com/auth/calendar.calendarlist.readonly");
    await expect(google.exchangeCode(request)).rejects.toThrow(GoogleCalendarNotGrantedError);
  });

  it("tells lost access from a temporary failure", async () => {
    answers.push(oauthError("invalid_grant"), oauthError("invalid_client"));
    await expect(google.refreshAccess("r")).rejects.toThrow(GoogleAccessLostError);
    await expect(google.refreshAccess("r")).rejects.toThrow(GoogleRequestError);

    answers.push(apiError(403, "insufficientPermissions"), apiError(403, "rateLimitExceeded"));
    await expect(google.listWritableCalendars("a")).rejects.toThrow(GoogleAccessLostError);
    await expect(google.listWritableCalendars("a")).rejects.toThrow(GoogleRequestError);
  });

  it("treats a token that is already revoked as success", async () => {
    answers.push(oauthError("invalid_token"), oauthError("invalid_request"));
    await google.revoke("r");
    await expect(google.revoke("r")).rejects.toThrow(GoogleRequestError);
  });

  it("creates the event with our ID and a meeting", async () => {
    answers.push(apiError(404, "notFound"), Response.json({ conferenceData: PENDING }));

    expect(await google.saveEvent({ ...TARGET, event: EVENT })).toEqual({ status: "pending" });
    expect(listMethods()).toEqual(["GET", "POST"]);
    expect(requests[1]?.url.searchParams.get("conferenceDataVersion")).toBe("1");
    expect(readBody(1)).toMatchObject({
      id: EVENT.id,
      conferenceData: { createRequest: { conferenceSolutionKey: { type: "hangoutsMeet" } } },
    });
  });

  it("updates the event when a parallel attempt has already created it", async () => {
    answers.push(
      apiError(404, "notFound"),
      apiError(409, "duplicate"),
      Response.json({ conferenceData: MEET }),
      Response.json({ conferenceData: MEET }),
    );

    expect(await google.saveEvent({ ...TARGET, event: EVENT })).toEqual({
      status: "ready",
      url: "https://meet.google.com/abc",
    });
    expect(listMethods()).toEqual(["GET", "POST", "GET", "PATCH"]);
    expect(readBody(3)).not.toHaveProperty("conferenceData");
  });

  it.each([
    ["keeps a meeting that is no longer asked for", MEET, false, false],
    ["does not ask twice while the meeting is being created", PENDING, true, false],
    ["asks again after a failure", { createRequest: { status: { statusCode: "failure" } } }, true, true],
  ])("%s", async (_name, conferenceData, shouldCreateMeet, isRequested) => {
    answers.push(Response.json({ conferenceData }), Response.json({ conferenceData }));

    await google.saveEvent({ ...TARGET, event: { ...EVENT, shouldCreateMeet } });

    expect("conferenceData" in readBody(1)).toBe(isRequested);
  });

  it("saves the event without a meeting when the calendar does not allow Meet", async () => {
    answers.push(apiError(404, "notFound"), apiError(400, "invalid"), Response.json({}));
    expect(await google.saveEvent({ ...TARGET, event: EVENT })).toEqual({ status: "failed" });
  });

  it("reports a deleted calendar, but not a deleted event", async () => {
    answers.push(apiError(404, "notFound"), apiError(404, "notFound"));
    await expect(google.saveEvent({ ...TARGET, event: EVENT })).rejects.toThrow(GoogleCalendarUnavailableError);

    answers.push(apiError(410, "deleted"));
    await google.deleteEvent({ ...TARGET, eventId: EVENT.id });
  });

  it("collects busy time from every page and skips lessons, free and declined events", async () => {
    const time = { start: { dateTime: "2027-01-10T10:00:00+01:00" }, end: { dateTime: "2027-01-10T11:00:00+01:00" } };
    answers.push(
      Response.json({
        timeZone: "America/New_York",
        nextPageToken: "next",
        items: [
          time,
          { ...time, extendedProperties: { private: { uroko: "lesson" } } },
          { ...time, transparency: "transparent" },
          { ...time, attendees: [{ self: true, responseStatus: "declined" }] },
        ],
      }),
      Response.json({
        timeZone: "America/New_York",
        items: [{ start: { date: "2027-03-14" }, end: { date: "2027-03-15" } }],
      }),
    );

    const range = { from: new Date("2027-01-01T00:00:00Z"), to: new Date("2027-04-01T00:00:00Z") };
    expect(await google.listExternalBusyTimes({ ...TARGET, ...range })).toEqual([
      { startsAt: new Date("2027-01-10T09:00:00Z"), endsAt: new Date("2027-01-10T10:00:00Z") },
      { startsAt: new Date("2027-03-14T05:00:00Z"), endsAt: new Date("2027-03-15T04:00:00Z") },
    ]);
    expect(requests[1]?.url.searchParams.get("pageToken")).toBe("next");
  });
});
