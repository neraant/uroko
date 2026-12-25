"use client";

import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { SectionCard } from "@/shared/layout/section-card";

type MaterialsPanelProps = {
  lessonId: string;
};

export function MaterialsPanel(_props: MaterialsPanelProps) {
  const t = useTranslations("lesson.materials");

  return (
    <SectionCard title={t("title")}>
      <Typography variant="text-sm" color="muted">
        {t("empty")}
      </Typography>
    </SectionCard>
  );
}
