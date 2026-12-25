import { ChatIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";

export function LandingContacts({ email }: { email: string }) {
  const t = useTranslations("landing.contacts");

  return (
    <Column as="main" gap="xl" className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <ChatIllustration className="w-72" />
      <Column gap="sm">
        <Typography variant="heading-lg">{t("title")}</Typography>
        <Typography variant="text-lg">{t("description")}</Typography>
      </Column>
      <Column gap="xs">
        <Typography variant="text-sm" color="muted">
          {t("emailLabel")}
        </Typography>
        <a
          href={`mailto:${email}`}
          className="w-fit max-w-full rounded-sm text-xl font-semibold wrap-anywhere text-primary underline underline-offset-4 focus-ring"
        >
          {email}
        </a>
      </Column>
      <Typography color="muted">{t("hint")}</Typography>
    </Column>
  );
}
