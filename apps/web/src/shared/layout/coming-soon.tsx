import { WelcomeIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { useTranslations } from "next-intl";

type ComingSoonProps = {
  title?: string;
};

export function ComingSoon({ title }: ComingSoonProps) {
  const t = useTranslations("common.comingSoon");

  return (
    <EmptyState
      illustration={<WelcomeIllustration />}
      title={title ?? t("title")}
      titleAs={title ? "h1" : "h2"}
      description={t("description")}
    />
  );
}
