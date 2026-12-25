"use client";

import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { SectionCard } from "@/shared/layout/section-card";

type CallSectionProps = {
  lessonId: string;
};

export function CallSection(_props: CallSectionProps) {
  const t = useTranslations("call.lesson");

  return (
    <SectionCard title={t("title")}>
      <Typography variant="text-sm" color="muted">
        {t("empty")}
      </Typography>
    </SectionCard>
  );
}
