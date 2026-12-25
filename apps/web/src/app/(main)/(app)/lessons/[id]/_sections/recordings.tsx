"use client";

import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { SectionCard } from "@/shared/layout/section-card";

type RecordingsSectionProps = {
  lessonId: string;
};

export function RecordingsSection(_props: RecordingsSectionProps) {
  const t = useTranslations("recording.lesson");

  return (
    <SectionCard title={t("title")}>
      <Typography variant="text-sm" color="muted">
        {t("empty")}
      </Typography>
    </SectionCard>
  );
}
