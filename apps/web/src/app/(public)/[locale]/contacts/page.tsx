import { parseEnv } from "@workspace/contract/shared/env.schema";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { landingMetadata, type LandingPageProps, readLandingLocale } from "@/app/_server/landing-page";
import { LandingContacts } from "@/module/landing/components/landing-contacts";
import { LandingFrame } from "@/module/landing/components/landing-frame";
import { LANDING_PATHS } from "@/shared/routes.const";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: LandingPageProps): Promise<Metadata> {
  const locale = await readLandingLocale(params);
  const t = await getTranslations("landing.contacts");
  return landingMetadata({ locale, path: LANDING_PATHS.contacts, title: t("title"), description: t("description") });
}

export default async function Page({ params }: LandingPageProps) {
  await readLandingLocale(params);

  return (
    <LandingFrame path={LANDING_PATHS.contacts}>
      <LandingContacts email={parseEnv(process.env).SUPPORT_EMAIL} />
    </LandingFrame>
  );
}
