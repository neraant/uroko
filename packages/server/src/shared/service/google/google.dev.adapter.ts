import { rm } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { readDevJson, toFileName, writeDevFile } from "#src/shared/service/dev.file";
import {
  GoogleAccessLostError,
  GoogleCalendarNotGrantedError,
  type GoogleMeetType,
  type GooglePortType,
  type GooglePurposeType,
} from "#src/shared/service/google/google.port";

const ACCESS_LIFETIME_MS = 60 * 60_000;
const CALENDARS = [
  { id: "primary", name: "Main", isPrimary: true },
  { id: "lessons", name: "Lessons", isPrimary: false },
];

const codeSchema = z.object({
  email: z.email(),
  purpose: z.enum(["sign-in", "calendar"]),
  isCalendarGranted: z.boolean(),
});
const accountSchema = z.object({ hasAccess: z.boolean() });
// Google accepts only these characters.
const eventIdSchema = z.string().regex(/^[0-9a-v]{5,1024}$/);
const eventSchema = z.object({ meetUrl: z.string().nullable() });

export function createDevGoogleCode(consent: {
  email: string;
  purpose: GooglePurposeType;
  isCalendarGranted: boolean;
}): string {
  return Buffer.from(JSON.stringify(consent)).toString("base64url");
}

function readCode(code: string) {
  return codeSchema.parse(JSON.parse(Buffer.from(code, "base64url").toString()));
}

export function createDevGoogle({ dataDir, baseUrl }: { dataDir: string; baseUrl: string }): GooglePortType {
  const accountPath = (email: string) => join(dataDir, "google", toFileName(email, "json"));
  const eventPath = (email: string, calendarId: string, eventId: string) =>
    join(
      dataDir,
      "google",
      toFileName(email, "events"),
      toFileName(calendarId, "calendar"),
      toFileName(eventId, "json"),
    );

  async function requireAccess(email: string): Promise<void> {
    const account = accountSchema.nullable().parse(await readDevJson(accountPath(email)));
    if (!account?.hasAccess) {
      throw new GoogleAccessLostError();
    }
  }

  async function readMeet(path: string): Promise<GoogleMeetType> {
    const event = eventSchema.nullable().parse(await readDevJson(path));
    return event?.meetUrl ? { status: "ready", url: event.meetUrl } : { status: "none" };
  }

  const createAccess = (email: string) => ({
    accessToken: email,
    expiresAt: new Date(Date.now() + ACCESS_LIFETIME_MS),
  });

  return {
    createAuthorizationUrl: ({ purpose, state, redirectUri }) => {
      const url = new URL("/dev/google", baseUrl);
      url.search = new URLSearchParams({ purpose, state, redirectUri }).toString();
      return url.toString();
    },

    exchangeCode: async ({ code }) => {
      const { email, purpose, isCalendarGranted } = readCode(code);
      if (purpose === "calendar" && !isCalendarGranted) {
        throw new GoogleCalendarNotGrantedError();
      }
      if (purpose === "calendar") {
        await writeDevFile(accountPath(email), JSON.stringify({ hasAccess: true }));
      }
      return {
        ...createAccess(email),
        refreshToken: purpose === "calendar" ? email : null,
        profile: { id: `dev-${email}`, email, emailVerified: true, name: email.split("@")[0] ?? email },
      };
    },

    refreshAccess: async (email) => {
      await requireAccess(email);
      return createAccess(email);
    },

    revoke: (email) => writeDevFile(accountPath(email), JSON.stringify({ hasAccess: false })),

    listWritableCalendars: async (email) => {
      await requireAccess(email);
      return CALENDARS;
    },

    saveEvent: async ({ accessToken: email, calendarId, event }) => {
      await requireAccess(email);
      const path = eventPath(email, calendarId, eventIdSchema.parse(event.id));
      const current = await readMeet(path);
      const newUrl = event.shouldCreateMeet ? `https://meet.google.com/dev-${event.id}` : null;
      const meetUrl = current.status === "ready" ? current.url : newUrl;
      await writeDevFile(path, JSON.stringify({ ...event, meetUrl }, null, 2));
      return readMeet(path);
    },

    getMeet: async ({ accessToken: email, calendarId, eventId }) => {
      await requireAccess(email);
      return readMeet(eventPath(email, calendarId, eventId));
    },

    deleteEvent: async ({ accessToken: email, calendarId, eventId }) => {
      await requireAccess(email);
      await rm(eventPath(email, calendarId, eventId), { force: true });
    },

    listExternalBusyTimes: async ({ accessToken: email }) => {
      await requireAccess(email);
      return [];
    },
  };
}
