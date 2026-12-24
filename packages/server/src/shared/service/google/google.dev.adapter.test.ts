import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDevGoogle } from "#src/shared/service/google/google.dev.adapter";
import {
  GoogleAccessLostError,
  GoogleCalendarNotGrantedError,
  GoogleCalendarUnavailableError,
} from "#src/shared/service/google/google.port";

const REDIRECT_URI = "http://localhost:3000/callback";
const EVENT = {
  id: "0a1b2c",
  title: "Lesson",
  description: "",
  startsAt: new Date("2027-01-10T10:00:00Z"),
  endsAt: new Date("2027-01-10T11:00:00Z"),
  timeZone: "Europe/Warsaw",
  shouldCreateMeet: true,
};

describe("dev Google", () => {
  let dataDir: string;
  let google: ReturnType<typeof createDevGoogle>;

  beforeEach(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "google-"));
    google = createDevGoogle({ dataDir, baseUrl: "http://localhost:3000" });
  });

  afterEach(async () => {
    await rm(dataDir, { recursive: true });
  });

  const connect = (isCalendarGranted = true) => {
    const consent = { email: "ada@example.com", isCalendarGranted };
    const answer = new URL(google.dev.answerConsent({ redirectUri: REDIRECT_URI, state: "s", consent }));
    const code = answer.searchParams.get("code") ?? "";
    return google.exchangeCode({ purpose: "calendar", code, redirectUri: REDIRECT_URI });
  };

  it("keeps the meeting when an event is saved again", async () => {
    const { accessToken } = await connect();
    const created = await google.saveEvent({ accessToken, calendarId: "primary", event: EVENT });
    expect(created.status).toBe("ready");

    const moved = { ...EVENT, startsAt: new Date("2027-01-11T10:00:00Z"), endsAt: new Date("2027-01-11T11:00:00Z") };
    expect(await google.saveEvent({ accessToken, calendarId: "primary", event: moved })).toEqual(created);
  });

  it("does not connect when the user leaves out the calendar permission", async () => {
    await expect(connect(false)).rejects.toThrow(GoogleCalendarNotGrantedError);
    await expect(google.refreshAccess("ada@example.com")).rejects.toThrow(GoogleAccessLostError);
  });

  it("reports lost access after a revoke until the next connection", async () => {
    const { accessToken, refreshToken } = await connect();
    await google.revoke(refreshToken ?? "");

    await expect(google.refreshAccess(refreshToken ?? "")).rejects.toThrow(GoogleAccessLostError);
    await expect(google.listWritableCalendars(accessToken)).rejects.toThrow(GoogleAccessLostError);

    await connect();
    expect(await google.listWritableCalendars(accessToken)).not.toEqual([]);
  });

  it("reports as busy only the events that Uroko did not create", async () => {
    const { accessToken } = await connect();
    const external = { startsAt: new Date("2027-01-12T10:00:00Z"), endsAt: new Date("2027-01-12T11:00:00Z") };
    await google.saveEvent({ accessToken, calendarId: "primary", event: EVENT });
    await google.dev.addExternalEvent({ email: accessToken, title: "Dentist", ...external });

    const range = { from: new Date("2027-01-01T00:00:00Z"), to: new Date("2027-02-01T00:00:00Z") };
    expect(await google.listExternalBusyTimes({ accessToken, calendarId: "primary", ...range })).toEqual([external]);
  });

  it("refuses a calendar that does not exist", async () => {
    const { accessToken } = await connect();
    await expect(google.saveEvent({ accessToken, calendarId: "deleted", event: EVENT })).rejects.toThrow(
      GoogleCalendarUnavailableError,
    );
  });

  it("sends the consent answer only to this app", () => {
    const answer = { redirectUri: "https://evil.example.com/callback", state: "s", consent: null };
    expect(() => google.dev.answerConsent(answer)).toThrow("redirect_uri_mismatch");
  });
});
