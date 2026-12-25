"use client";

import { skipToken, useQuery } from "@tanstack/react-query";
import { durationMinutesSchema } from "@workspace/contract/lesson/lesson.schema";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { useFormatter, useTranslations } from "next-intl";
import { orpc } from "@/shared/orpc/orpc.client";

type OverlapWarningProps = {
  startsAt: Date | null;
  durationMinutes: number | string;
};

export function OverlapWarning({ startsAt, durationMinutes }: OverlapWarningProps) {
  const t = useTranslations("lesson.create.overlap");
  const format = useFormatter();
  const duration = durationMinutesSchema.safeParse(durationMinutes);
  const { data: overlaps = [] } = useQuery(
    orpc.lesson.findOverlaps.queryOptions({
      input: startsAt && duration.success ? { startsAt, durationMinutes: duration.data } : skipToken,
    }),
  );

  if (overlaps.length === 0) {
    return null;
  }

  return (
    <Banner variant="warning" title={t("title")}>
      <ul>
        {overlaps.map(({ id, title, startsAt: from, endsAt }) => (
          <li key={id}>
            {title ?? t("busy")}, {format.dateTimeRange(from, endsAt, "time")}
          </li>
        ))}
      </ul>
      {t("hint")}
    </Banner>
  );
}
