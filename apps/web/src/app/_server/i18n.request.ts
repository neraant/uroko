import { cookies, headers } from "next/headers";
import type { Messages } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { getSavedPreferences } from "@/app/_server/saved-preferences";
import { formats } from "@/shared/format/formats.const";
import { detectLocale, LOCALE_COOKIE, toLocale } from "@workspace/contract/shared/locale.detect";
import { messages } from "@/shared/i18n/messages.const";

const DEFAULT_TIME_ZONE = "UTC";

export default getRequestConfig(async ({ requestLocale }) => {
  const { locale, timeZone } = await getPreferences(toLocale(await requestLocale));

  return { locale, messages: messages[locale] as Messages, formats, timeZone };
});

async function getPreferences(addressLocale: ReturnType<typeof toLocale>) {
  if (addressLocale) {
    return { locale: addressLocale, timeZone: DEFAULT_TIME_ZONE };
  }
  const visitorLocale = await getVisitorLocale();
  const saved = await getSavedPreferencesOrNull();
  return { locale: saved?.locale ?? visitorLocale, timeZone: saved?.timeZone ?? DEFAULT_TIME_ZONE };
}

async function getVisitorLocale() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  return toLocale(cookieStore.get(LOCALE_COOKIE)?.value) ?? detectLocale(headerStore.get("accept-language"));
}

// The error screen needs a language too, so a database failure must not reach it from here. `requireActor` reports it.
async function getSavedPreferencesOrNull() {
  try {
    return await getSavedPreferences();
  } catch {
    return null;
  }
}
