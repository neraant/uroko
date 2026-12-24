"use client";

import { ScheduleIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { useTranslations } from "next-intl";

export default function Page() {
  const t = useTranslations("student.card.empty");

  return <EmptyState illustration={<ScheduleIllustration />} title={t("lessons")} />;
}
