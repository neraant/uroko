import {
  BoardIllustration,
  HomeworkIllustration,
  PaymentsIllustration,
  RecordingsIllustration,
  ScheduleIllustration,
} from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { cn } from "@workspace/design-system/lib/utils";
import { useTranslations } from "next-intl";

export const FEATURES_ID = "features";

const FEATURES = [
  { name: "board", illustration: BoardIllustration, className: "bg-sun lg:col-span-3" },
  { name: "call", illustration: RecordingsIllustration, className: "bg-sky lg:col-span-3" },
  { name: "calendar", illustration: ScheduleIllustration, className: "bg-mint lg:col-span-2" },
  { name: "homework", illustration: HomeworkIllustration, className: "bg-pink lg:col-span-2" },
  { name: "payments", illustration: PaymentsIllustration, className: "bg-coral lg:col-span-2" },
] as const;

const MORE_FEATURES = [
  { name: "groups", className: "bg-mint-soft text-mint-text" },
  { name: "chats", className: "bg-sky-soft text-sky-text" },
  { name: "studentDashboard", className: "bg-sun-soft text-sun-text" },
  { name: "reminders", className: "bg-pink-soft text-pink-text" },
  { name: "recordings", className: "bg-coral-soft text-coral-text" },
] as const;

export function LandingFeatures() {
  const t = useTranslations("landing.features");

  return (
    <Column
      as="section"
      id={FEATURES_ID}
      gap="xl"
      className="mx-auto max-w-6xl scroll-mt-16 px-4 pt-12 pb-16 sm:px-6 lg:pt-16 lg:pb-24"
    >
      <Column gap="sm" className="max-w-2xl">
        <Typography as="h2" variant="heading-lg" className="sm:text-4xl">
          {t("title")}
        </Typography>
        <Typography variant="text-lg" color="muted">
          {t("description")}
        </Typography>
      </Column>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        {FEATURES.map(({ name, illustration: Illustration, className }) => (
          <Column as="li" key={name} gap="lg" padding="lg" className={cn("rounded-3xl text-ink", className)}>
            <Illustration className="mx-auto" />
            <Column gap="sm">
              <Typography variant="heading-sm" color="inherit" className="sm:text-xl">
                {t(`${name}.title`)}
              </Typography>
              <Typography color="inherit">{t(`${name}.description`)}</Typography>
            </Column>
          </Column>
        ))}
      </ul>
      <Row gap="sm">
        <Typography as="h3" variant="heading-sm" className="mr-2">
          {t("more.title")}
        </Typography>
        <ul className="contents">
          {MORE_FEATURES.map(({ name, className }) => (
            <li key={name} className={cn("rounded-full px-4 py-2 text-sm font-semibold", className)}>
              {t(`more.${name}`)}
            </li>
          ))}
        </ul>
      </Row>
    </Column>
  );
}
