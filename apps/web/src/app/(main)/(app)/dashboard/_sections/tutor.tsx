"use client";

import { WelcomeIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { useTranslations } from "next-intl";

export function TutorSection() {
  const t = useTranslations("dashboard.tutor");

  return (
    <EmptyState illustration={<WelcomeIllustration />} title={t("empty.title")} description={t("empty.description")} />
  );
}
