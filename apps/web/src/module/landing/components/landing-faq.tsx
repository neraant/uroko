import { Typography } from "@workspace/design-system/components/ui/typography";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";

const QUESTIONS = ["install", "students", "groups", "payments", "phone", "privacy"] as const;

export function LandingFaq() {
  const t = useTranslations("landing.faq");

  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_2fr] lg:py-24">
      <Typography as="h2" variant="heading-lg" className="sm:text-4xl lg:text-3xl">
        {t("title")}
      </Typography>
      <div className="border-t-(length:--stroke) border-border">
        {QUESTIONS.map((question) => (
          <details key={question} className="group border-b-(length:--stroke) border-border">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-5 text-lg font-semibold focus-ring [&::-webkit-details-marker]:hidden">
              {t(`${question}.question`)}
              <ChevronDown
                aria-hidden="true"
                className="size-6 shrink-0 text-primary transition-transform group-open:rotate-180"
              />
            </summary>
            <Typography className="max-w-2xl pb-6">{t(`${question}.answer`)}</Typography>
          </details>
        ))}
      </div>
    </section>
  );
}
