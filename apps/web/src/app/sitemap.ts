import { Locale } from "@workspace/contract/shared/locale.schema";
import type { MetadataRoute } from "next";
import { listLandingAddresses } from "@/app/_server/landing-page";
import { getSiteUrl } from "@/app/_server/site-url";
import { getLandingUrl, LANDING_PATHS } from "@/shared/routes.const";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const toAbsolute = (address: string) => new URL(address, siteUrl).href;

  return Object.values(LANDING_PATHS).flatMap((path) => {
    const languages = Object.fromEntries(
      Object.entries(listLandingAddresses(path)).map(([language, address]) => [language, toAbsolute(address)]),
    );
    return Object.values(Locale).map((locale) => ({
      url: toAbsolute(getLandingUrl(locale, path)),
      alternates: { languages },
    }));
  });
}
