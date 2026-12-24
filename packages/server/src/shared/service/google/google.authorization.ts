import type { GooglePurposeType } from "#src/shared/service/google/google.port";

export const CALENDAR_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events.owned",
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
];

const PURPOSE_PARAMS: Record<GooglePurposeType, { scopes: string[]; access_type: string; prompt: string }> = {
  "sign-in": { scopes: [], access_type: "online", prompt: "select_account" },
  // Without `consent` Google leaves out the refresh token when the user connects again.
  calendar: { scopes: CALENDAR_SCOPES, access_type: "offline", prompt: "consent" },
};

export function buildAuthorizationUrl(
  endpoint: string,
  {
    clientId,
    purpose,
    state,
    redirectUri,
  }: Record<"clientId" | "state" | "redirectUri", string> & {
    purpose: GooglePurposeType;
  },
): string {
  const { scopes, ...params } = PURPOSE_PARAMS[purpose];
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: ["openid", "email", "profile", ...scopes].join(" "),
    state,
    ...params,
  }).toString();
  return url.toString();
}
