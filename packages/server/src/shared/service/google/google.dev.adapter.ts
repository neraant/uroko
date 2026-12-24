import { rm } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { readDevJson, toFileName, writeDevFile } from "#src/shared/service/dev.file";
import {
  GoogleAccessLostError,
  type GoogleMeetType,
  type GooglePortType,
  type GooglePurposeType,
} from "#src/shared/service/google/google.port";

const ACCESS_LIFETIME_MS = 60 * 60_000;
const CALENDARS = [
  { id: "primary", name: "Main", isPrimary: true },
  { id: "lessons", name: "Lessons", isPrimary: false },
];

const codeSchema = z.object({ email: z.email(), purpose: z.enum(["sign-in", "calendar"]) });
const accountSchema = z.object({ hasAccess: z.boolean() });
const eventSchema = z.object({ meetUrl: z.string().nullable() });

/** The consent page at `/dev/google` sends this back as `code`. */
export function createDevGoogleCode(consent: { email: string; purpose: GooglePurposeType }): string {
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

  // Both tokens are the email, so an account needs no token table.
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
      const { email, purpose } = readCode(code);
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

    listCalendars: async (email) => {
      await requireAccess(email);
      return CALENDARS;
    },

    saveEvent: async ({ accessToken: email, calendarId, event }) => {
      await requireAccess(email);
      const path = eventPath(email, calendarId, event.id);
      const current = await readMeet(path);
      const newUrl = event.hasMeet ? `https://meet.google.com/dev-${event.id}` : null;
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

    listBusyTimes: async ({ accessToken: email }) => {
      await requireAccess(email);
      return [];
    },
  };
}
