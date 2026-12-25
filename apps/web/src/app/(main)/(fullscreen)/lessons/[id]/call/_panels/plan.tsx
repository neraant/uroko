"use client";

import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { SectionCard } from "@/shared/layout/section-card";

type PlanPanelProps = {
  lessonId: string;
};

export function PlanPanel(_props: PlanPanelProps) {
  const t = useTranslations("lesson.plan");

  return (
    <SectionCard title={t("title")}>
      <Typography variant="text-sm" color="muted">
        {t("empty")}
      </Typography>
    </SectionCard>
  );
}
