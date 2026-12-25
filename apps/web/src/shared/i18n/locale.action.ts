"use server";

import { type LocaleType, localeSchema } from "@workspace/contract/shared/locale.schema";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, LOCALE_COOKIE_OPTIONS } from "@/shared/i18n/locale";

export async function changeLocale(locale: LocaleType): Promise<void> {
  const store = await cookies();
  store.set(LOCALE_COOKIE, localeSchema.parse(locale), LOCALE_COOKIE_OPTIONS);
}
