import { LOCALE_COOKIE } from "@workspace/contract/shared/locale.detect";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

export const LOCALE_COOKIE_OPTIONS = {
  name: LOCALE_COOKIE,
  maxAge: ONE_YEAR_SECONDS,
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
} as const;
