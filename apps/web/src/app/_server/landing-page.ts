import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { toLocale } from "@workspace/contract/shared/locale.detect";
import { getLandingUrl, type LandingPathType, routes } from "@/shared/routes.const";

export type LandingPageProps = { params: Promise<{ locale: string }> };

const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 };

export async function readLandingLocale(params: LandingPageProps["params"]): Promise<LocaleType> {
  const locale = toLocale((await params).locale) ?? notFound();
  setRequestLocale(locale);
  return locale;
}

export function listLandingAddresses(path: LandingPathType): Record<LocaleType | "x-default", string> {
  return {
    [Locale.En]: getLandingUrl(Locale.En, path),
    [Locale.Ru]: getLandingUrl(Locale.Ru, path),
    "x-default": path ? getLandingUrl(Locale.En, path) : routes.home,
  };
}

type LandingMetadataProps = {
  locale: LocaleType;
  path: LandingPathType;
  title: Metadata["title"];
  description: string;
};

export async function landingMetadata({ locale, path, title, description }: LandingMetadataProps): Promise<Metadata> {
  const t = await getTranslations({ locale });
  const url = getLandingUrl(locale, path);

  return {
    title,
    description,
    alternates: { canonical: url, languages: listLandingAddresses(path) },
    openGraph: {
      type: "website",
      siteName: t("common.app.title"),
      locale,
      url,
      images: [{ url: `/landing/social-${locale}.png`, ...SOCIAL_IMAGE_SIZE, alt: t("landing.meta.imageAlt") }],
    },
    twitter: { card: "summary_large_image" },
  };
}
