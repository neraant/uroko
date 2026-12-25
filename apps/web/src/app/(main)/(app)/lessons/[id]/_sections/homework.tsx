"use client";

import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { SectionCard } from "@/shared/layout/section-card";

type HomeworkSectionProps = {
  lessonId: string;
};

export function HomeworkSection(_props: HomeworkSectionProps) {
  const t = useTranslations("homework.lesson");

  return (
    <SectionCard title={t("title")}>
      <Typography variant="text-sm" color="muted">
        {t("empty")}
      </Typography>
    </SectionCard>
  );
}
