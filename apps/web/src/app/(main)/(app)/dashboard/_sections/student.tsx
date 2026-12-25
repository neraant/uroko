"use client";

import { WelcomeIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { useTranslations } from "next-intl";

export function StudentSection() {
  const t = useTranslations("dashboard.student");

  return (
    <EmptyState illustration={<WelcomeIllustration />} title={t("empty.title")} description={t("empty.description")} />
  );
}
