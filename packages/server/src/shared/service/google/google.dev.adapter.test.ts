import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDevGoogle, createDevGoogleCode } from "#src/shared/service/google/google.dev.adapter";
import {
  GoogleAccessLostError,
  GoogleCalendarNotGrantedError,
  type GooglePortType,
} from "#src/shared/service/google/google.port";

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
  let google: GooglePortType;

  beforeEach(async () => {
    dataDir = await mkdtemp(join(tmpdir(), "google-"));
    google = createDevGoogle({ dataDir, baseUrl: "http://localhost:3000" });
  });

  afterEach(async () => {
    await rm(dataDir, { recursive: true });
  });

  const connect = (isCalendarGranted = true) =>
    google.exchangeCode({
      code: createDevGoogleCode({ email: "ada@example.com", purpose: "calendar", isCalendarGranted }),
      redirectUri: "http://localhost:3000/callback",
    });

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
});
