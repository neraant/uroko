import type { LocaleType } from "@workspace/contract/shared/locale.schema";
import { toLocale } from "@workspace/contract/shared/locale.detect";

const CHOSEN_LOCALE_KEY = "uroko_chosen_locale";

export function rememberChosenLocale(locale: LocaleType): void {
  window.sessionStorage.setItem(CHOSEN_LOCALE_KEY, locale);
}

export function takeChosenLocale(): LocaleType | undefined {
  const locale = toLocale(window.sessionStorage.getItem(CHOSEN_LOCALE_KEY) ?? undefined);
  window.sessionStorage.removeItem(CHOSEN_LOCALE_KEY);
  return locale;
}
