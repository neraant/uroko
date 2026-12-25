import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { DeepWater } from "@/module/landing/components/deep-water";
import { GetStartedLink } from "@/module/landing/components/get-started-link";
import { HeroScene } from "@/module/landing/components/hero-scene";
import { FEATURES_ID } from "@/module/landing/components/landing-features";
import { ScalesEdge } from "@/module/landing/components/scales-edge";

export function LandingHero() {
  const t = useTranslations("landing.hero");

  return (
    <>
      <DeepWater className="overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 pt-8 pb-4 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-14 lg:pb-10">
          <Column gap="xl">
            <Typography variant="heading-xl" color="inherit" className="lg:text-6xl">
              {t("title")}
            </Typography>
            <Typography variant="text-lg" color="inherit" className="max-w-xl">
              {t("description")}
            </Typography>
            <Row gap="xl">
              <GetStartedLink />
              <a
                href={`#${FEATURES_ID}`}
                className="rounded-sm py-2 font-semibold underline underline-offset-4 focus-ring hover:text-sun"
              >
                {t("more")}
              </a>
            </Row>
          </Column>
          <HeroScene className="mx-auto max-w-xl" />
        </div>
      </DeepWater>
      <ScalesEdge />
    </>
  );
}
