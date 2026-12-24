import { randomUUID } from "node:crypto";
import { readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { isMissingFile, readDevJson, toFileName, writeDevFile } from "#src/shared/service/dev.file";
import { buildAuthorizationUrl } from "#src/shared/service/google/google.authorization";
import {
  GoogleAccessLostError,
  GoogleCalendarNotGrantedError,
  GoogleCalendarUnavailableError,
  type GoogleMeetType,
  type GooglePortType,
} from "#src/shared/service/google/google.port";

const ACCESS_LIFETIME_MS = 60 * 60_000;
const PRIMARY_CALENDAR = { id: "primary", name: "Main", isPrimary: true };
const CALENDARS = [PRIMARY_CALENDAR, { id: "lessons", name: "Lessons", isPrimary: false }];

const consentSchema = z.object({ email: z.email().toLowerCase(), isCalendarGranted: z.boolean() });
const accountSchema = z.object({ email: z.string(), hasAccess: z.boolean() });
// Google accepts only these characters.
const eventIdSchema = z.string().regex(/^[0-9a-v]{5,1024}$/);
const eventSchema = z.object({
  title: z.string(),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  meetUrl: z.string().nullable(),
  isExternal: z.boolean(),
});

type DevGoogleEventType = z.infer<typeof eventSchema> & { calendarName: string };
type DevGoogleAccountType = z.infer<typeof accountSchema> & { events: DevGoogleEventType[] };

/** What the page at /dev/google does on behalf of the user and of Google. */
export type DevGoogleToolsType = {
  answerConsent: (answer: {
    redirectUri: string;
    state: string;
    consent: z.input<typeof consentSchema> | null;
  }) => string;
  listAccounts: () => Promise<DevGoogleAccountType[]>;
  addExternalEvent: (event: { email: string; title: string; startsAt: Date; endsAt: Date }) => Promise<void>;
};

export function createDevGoogle({
  dataDir,
  baseUrl,
}: {
  dataDir: string;
  baseUrl: string;
}): GooglePortType & { dev: DevGoogleToolsType } {
  const accountsDir = join(dataDir, "google");
  const accountPath = (email: string) => join(accountsDir, toFileName(email, "json"));
  const calendarDir = (email: string, calendarId: string) =>
    join(accountsDir, toFileName(email, "events"), toFileName(calendarId, "calendar"));
  const eventPath = (email: string, calendarId: string, eventId: string) =>
    join(calendarDir(email, calendarId), toFileName(eventIdSchema.parse(eventId), "json"));

  const setAccess = (email: string, hasAccess: boolean) =>
    writeDevFile(accountPath(email), JSON.stringify({ email, hasAccess }));

  async function requireAccess(email: string, calendarId?: string): Promise<void> {
    const account = accountSchema.nullable().parse(await readDevJson(accountPath(email)));
    if (!account?.hasAccess) {
      throw new GoogleAccessLostError();
    }
    if (calendarId !== undefined && !CALENDARS.some(({ id }) => id === calendarId)) {
      throw new GoogleCalendarUnavailableError();
    }
  }

  async function readMeet(path: string): Promise<GoogleMeetType> {
    const event = eventSchema.nullable().parse(await readDevJson(path));
    return event?.meetUrl ? { status: "ready", url: event.meetUrl } : { status: "none" };
  }

  async function readEvents(email: string, calendarId: string) {
    const dir = calendarDir(email, calendarId);
    const events = await Promise.all((await listFiles(dir)).map((name) => readDevJson(join(dir, name))));
    return z.array(eventSchema).parse(events.filter((event) => event !== null));
  }

  const createAccess = (email: string) => ({
    accessToken: email,
    expiresAt: new Date(Date.now() + ACCESS_LIFETIME_MS),
  });

  return {
    createAuthorizationUrl: (request) =>
      buildAuthorizationUrl(new URL("/dev/google", baseUrl).toString(), { clientId: "dev", ...request }),

    exchangeCode: async ({ purpose, code }) => {
      const { email, isCalendarGranted } = consentSchema.parse(JSON.parse(Buffer.from(code, "base64url").toString()));
      if (purpose === "calendar") {
        if (!isCalendarGranted) {
          throw new GoogleCalendarNotGrantedError();
        }
        await setAccess(email, true);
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

    revoke: (email) => setAccess(email, false),

    listWritableCalendars: async (email) => {
      await requireAccess(email);
      return CALENDARS;
    },

    saveEvent: async ({ accessToken: email, calendarId, event }) => {
      await requireAccess(email, calendarId);
      const path = eventPath(email, calendarId, event.id);
      const current = await readMeet(path);
      const newUrl = event.shouldCreateMeet ? `https://meet.google.com/dev-${event.id}` : null;
      const meetUrl = current.status === "ready" ? current.url : newUrl;
      await writeDevFile(path, JSON.stringify({ ...event, meetUrl, isExternal: false }, null, 2));
      return readMeet(path);
    },

    getMeet: async ({ accessToken: email, calendarId, eventId }) => {
      await requireAccess(email, calendarId);
      return readMeet(eventPath(email, calendarId, eventId));
    },

    deleteEvent: async ({ accessToken: email, calendarId, eventId }) => {
      await requireAccess(email);
      await rm(eventPath(email, calendarId, eventId), { force: true });
    },

    listExternalBusyTimes: async ({ accessToken: email, calendarId, from, to }) => {
      await requireAccess(email, calendarId);
      return (await readEvents(email, calendarId))
        .filter(({ isExternal, startsAt, endsAt }) => isExternal && startsAt < to && endsAt > from)
        .map(({ startsAt, endsAt }) => ({ startsAt, endsAt }));
    },

    dev: {
      answerConsent: ({ redirectUri, state, consent }) => {
        const url = new URL(redirectUri);
        if (url.origin !== new URL(baseUrl).origin) {
          throw new Error("redirect_uri_mismatch: the address is not in this app");
        }
        url.searchParams.set("state", state);
        if (consent) {
          const code = JSON.stringify(consentSchema.parse(consent));
          url.searchParams.set("code", Buffer.from(code).toString("base64url"));
        } else {
          url.searchParams.set("error", "access_denied");
        }
        return url.toString();
      },

      listAccounts: async () => {
        const names = (await listFiles(accountsDir)).filter((name) => name.endsWith(".json"));
        const accounts = await Promise.all(names.map((name) => readDevJson(join(accountsDir, name))));
        return Promise.all(
          z
            .array(accountSchema)
            .parse(accounts)
            .map(async (account) => ({
              ...account,
              events: (await Promise.all(CALENDARS.map((calendar) => readNamedEvents(account.email, calendar)))).flat(),
            })),
        );
      },

      addExternalEvent: async ({ email, ...event }) => {
        await requireAccess(email);
        const id = randomUUID().replaceAll("-", "");
        const content = { id, ...event, meetUrl: null, isExternal: true };
        await writeDevFile(eventPath(email, PRIMARY_CALENDAR.id, id), JSON.stringify(content, null, 2));
      },
    },
  };

  async function readNamedEvents(email: string, { id, name }: { id: string; name: string }) {
    return (await readEvents(email, id)).map((event) => ({ ...event, calendarName: name }));
  }
}

async function listFiles(dir: string): Promise<string[]> {
  try {
    return await readdir(dir);
  } catch (error) {
    if (isMissingFile(error)) {
      return [];
    }
    throw error;
  }
}
