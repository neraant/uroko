"use server";

import { type LocaleType, localeSchema } from "@workspace/contract/shared/locale.schema";
import { cookies } from "next/headers";
import { LOCALE_COOKIE_OPTIONS } from "@/shared/i18n/locale-cookie.const";

export async function changeLocale(locale: LocaleType): Promise<void> {
  const store = await cookies();
  store.set({ ...LOCALE_COOKIE_OPTIONS, value: localeSchema.parse(locale) });
}
