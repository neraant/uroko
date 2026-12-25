import { z } from "zod";

export const GoogleConnectionStatus = { Active: "active", ReconnectNeeded: "reconnect_needed" } as const;
export type GoogleConnectionStatusType = (typeof GoogleConnectionStatus)[keyof typeof GoogleConnectionStatus];

export const GoogleConnectResult = {
  Connected: "connected",
  Denied: "denied",
  NotGranted: "not-granted",
  Failed: "failed",
} as const;
export type GoogleConnectResultType = (typeof GoogleConnectResult)[keyof typeof GoogleConnectResult];

export const googleConnectionDtoSchema = z.object({
  email: z.string(),
  status: z.enum(GoogleConnectionStatus),
  calendarId: z.string().nullable(),
});
export type GoogleConnectionDtoType = z.infer<typeof googleConnectionDtoSchema>;

const googleCalendarDtoSchema = z.object({ id: z.string(), name: z.string(), isPrimary: z.boolean() });

/** `calendars` is null when Google did not give the list. */
export const googleSettingsDtoSchema = z.object({
  connection: googleConnectionDtoSchema.nullable(),
  calendars: z.array(googleCalendarDtoSchema).nullable(),
});
export type GoogleSettingsDtoType = z.infer<typeof googleSettingsDtoSchema>;

export const chooseGoogleCalendarInputSchema = z.object({ calendarId: z.string().min(1).max(1024) });
export type ChooseGoogleCalendarInputType = z.infer<typeof chooseGoogleCalendarInputSchema>;
