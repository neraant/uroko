"use server";

import { type LocaleType, localeSchema } from "@workspace/contract/shared/locale.schema";
import { cookies } from "next/headers";
import { LOCALE_COOKIE } from "@workspace/contract/shared/locale.detect";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

export async function changeLocale(locale: LocaleType): Promise<void> {
  const store = await cookies();
  store.set(LOCALE_COOKIE, localeSchema.parse(locale), {
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
