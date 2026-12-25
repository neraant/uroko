import { cookies, headers } from "next/headers";
import type { Messages } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { formats } from "@/shared/format/formats.const";
import { detectLocale, LOCALE_COOKIE, toLocale } from "@workspace/contract/shared/locale.detect";
import { messages } from "@/shared/i18n/messages.const";

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = toLocale(await requestLocale) ?? (await getVisitorLocale());

  return { locale, messages: messages[locale] as Messages, formats, timeZone: "UTC" };
});

async function getVisitorLocale() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  return toLocale(cookieStore.get(LOCALE_COOKIE)?.value) ?? detectLocale(headerStore.get("accept-language"));
}
