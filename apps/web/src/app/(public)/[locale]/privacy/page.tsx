import type { Metadata } from "next";
import { landingMetadata, type LandingPageProps, readLandingLocale } from "@/app/_server/landing-page";
import { LandingFrame } from "@/module/landing/components/landing-frame";
import { LegalDocument } from "@/module/landing/components/legal-document";
import { privacy } from "@/module/landing/content/privacy.const";
import { LANDING_PATHS } from "@/shared/routes.const";

export async function generateMetadata({ params }: LandingPageProps): Promise<Metadata> {
  const locale = await readLandingLocale(params);
  const { title, summary } = privacy[locale];
  return landingMetadata({ locale, path: LANDING_PATHS.privacy, title, description: summary });
}

export default async function Page({ params }: LandingPageProps) {
  const locale = await readLandingLocale(params);

  return (
    <LandingFrame path={LANDING_PATHS.privacy}>
      <LegalDocument document={privacy[locale]} />
    </LandingFrame>
  );
}
