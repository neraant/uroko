"use client";

import { HomeworkIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { useTranslations } from "next-intl";

export default function Page() {
  const t = useTranslations("student.card.empty");

  return <EmptyState illustration={<HomeworkIllustration />} title={t("homework")} />;
}
