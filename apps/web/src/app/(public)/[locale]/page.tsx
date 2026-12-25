import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { landingMetadata, type LandingPageProps, readLandingLocale } from "@/app/_server/landing-page";
import { LandingFaq } from "@/module/landing/components/landing-faq";
import { LandingFeatures } from "@/module/landing/components/landing-features";
import { LandingFinalCall } from "@/module/landing/components/landing-final-call";
import { LandingFrame } from "@/module/landing/components/landing-frame";
import { LandingHero } from "@/module/landing/components/landing-hero";
import { LandingSteps } from "@/module/landing/components/landing-steps";
import { LANDING_PATHS } from "@/shared/routes.const";

export async function generateMetadata({ params }: LandingPageProps): Promise<Metadata> {
  const locale = await readLandingLocale(params);
  const t = await getTranslations("landing.meta");
  return landingMetadata({
    locale,
    path: LANDING_PATHS.home,
    title: { absolute: t("title") },
    description: t("description"),
  });
}

export default async function Page({ params }: LandingPageProps) {
  await readLandingLocale(params);

  return (
    <LandingFrame path={LANDING_PATHS.home}>
      <main>
        <LandingHero />
        <LandingFeatures />
        <LandingSteps />
        <LandingFaq />
        <LandingFinalCall />
      </main>
    </LandingFrame>
  );
}
