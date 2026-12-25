import { Fish } from "@workspace/design-system/components/illustrations/fish";
import { Column } from "@workspace/design-system/components/layout/column";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { DeepWater } from "@/module/landing/components/deep-water";
import { GetStartedLink } from "@/module/landing/components/get-started-link";
import { ScalesEdge } from "@/module/landing/components/scales-edge";

export function LandingFinalCall() {
  const t = useTranslations("landing.finalCall");

  return (
    <>
      <div className="-scale-y-100">
        <ScalesEdge />
      </div>
      <DeepWater>
        <Column align="center" gap="xl" className="mx-auto max-w-3xl px-4 pt-10 pb-16 sm:px-6 lg:pb-20">
          <svg viewBox="0 0 330 100" aria-hidden="true" className="h-auto w-80 max-w-full">
            <Fish x={56} y={54} size={0.6} color="mint" className="animate-bob" />
            <Fish x={130} y={40} size={0.6} color="sun" className="animate-bob [animation-delay:-1s]" />
            <Fish x={204} y={58} size={0.6} color="pink" className="animate-bob [animation-delay:-2s]" />
            <Fish x={284} y={46} size={0.7} mood="surprised" className="animate-bob [animation-delay:-3s]" />
          </svg>
          <Typography as="h2" variant="heading-lg" color="inherit" align="center" className="sm:text-4xl">
            {t("title")}
          </Typography>
          <Typography variant="text-lg" color="inherit" align="center">
            {t("description")}
          </Typography>
          <GetStartedLink />
        </Column>
      </DeepWater>
    </>
  );
}
