"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { LessonFormat } from "@workspace/contract/lesson/lesson.schema";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { SectionCard } from "@/shared/layout/section-card";
import { orpc } from "@/shared/orpc/orpc.client";

type RecordingsSectionProps = {
  lessonId: string;
};

export function RecordingsSection({ lessonId }: RecordingsSectionProps) {
  const t = useTranslations("recording.lesson");
  const { data: lesson } = useSuspenseQuery(orpc.lesson.get.queryOptions({ input: { id: lessonId } }));

  if (lesson.format !== LessonFormat.Uroko) {
    return null;
  }

  return (
    <SectionCard title={t("title")}>
      <Typography variant="text-sm" color="muted">
        {t("empty")}
      </Typography>
    </SectionCard>
  );
}
