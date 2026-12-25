import { Fish } from "@workspace/design-system/components/illustrations/fish";
import { Column } from "@workspace/design-system/components/layout/column";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";

const STEPS = [
  { name: "signUp", sceneLeft: 124 },
  { name: "invite", sceneLeft: 70 },
  { name: "teach", sceneLeft: 20 },
] as const;
const SCHOOL = [
  { x: 196, y: 48, size: 0.95, color: "coral", mood: "studious" },
  { x: 108, y: 32, size: 0.5, color: "mint", mood: "happy" },
  { x: 58, y: 64, size: 0.5, color: "pink", mood: "happy" },
] as const;

export function LandingSteps() {
  const t = useTranslations("landing.steps");

  return (
    <section className="bg-sky-soft">
      <Column className="mx-auto max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:py-24">
        <Typography as="h2" variant="heading-lg" className="max-w-2xl sm:text-4xl">
          {t("title")}
        </Typography>
        <ol className="grid gap-10 md:grid-cols-3 md:gap-8">
          {STEPS.map(({ name, sceneLeft }, index) => (
            <Column as="li" key={name} gap="sm">
              <svg
                viewBox={`${sceneLeft} 0 ${250 - sceneLeft} 96`}
                aria-hidden="true"
                className="h-24 w-auto self-start"
              >
                {SCHOOL.slice(0, index + 1).map((fish) => (
                  <Fish key={fish.color} {...fish} className="animate-bob" />
                ))}
              </svg>
              <Typography variant="heading-sm" className="sm:text-xl">
                {index + 1}. {t(`${name}.title`)}
              </Typography>
              <Typography>{t(`${name}.description`)}</Typography>
            </Column>
          ))}
        </ol>
      </Column>
    </section>
  );
}
