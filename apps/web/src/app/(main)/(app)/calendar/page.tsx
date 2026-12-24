"use client";

import { ScheduleIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { useTranslations } from "next-intl";

export default function Page() {
  const t = useTranslations("lesson.calendar");

  return (
    <PageContainer title={t("title")}>
      <EmptyState
        illustration={<ScheduleIllustration />}
        title={t("empty.title")}
        description={t("empty.description")}
      />
    </PageContainer>
  );
}
