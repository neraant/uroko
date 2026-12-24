import { Locale, type LocaleType, localeSchema } from "@workspace/contract/shared/locale.schema";

export const LOCALE_COOKIE = "uroko_locale";

export function toLocale(value: string | undefined): LocaleType | undefined {
  return localeSchema.safeParse(value).data;
}

export function detectLocale(acceptLanguage: string | null): LocaleType {
  const preferred = (acceptLanguage ?? "")
    .split(",")
    .map((entry) => {
      const [tag = "", ...parameters] = entry.trim().toLowerCase().split(";");
      const quality = parameters.find((parameter) => parameter.trim().startsWith("q="));
      return { locale: toLocale(tag.split("-")[0]), quality: quality ? Number(quality.trim().slice(2)) : 1 };
    })
    .filter(({ quality }) => quality > 0)
    .sort((first, second) => second.quality - first.quality);

  return preferred.find(({ locale }) => locale)?.locale ?? Locale.En;
}
