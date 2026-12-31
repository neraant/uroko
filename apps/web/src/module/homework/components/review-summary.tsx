"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFormatter, useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { getWorkPath } from "@/module/homework/utils/work.path";
import { LinkRow, LinkRows } from "@/shared/layout/link-rows";
import { orpc } from "@/shared/orpc/orpc.client";

const SHOWN_WORKS = 5;

export function ReviewSummary() {
  use(browser());
  const t = useTranslations("homework");
  const format = useFormatter();
  const { data } = useSuspenseQuery(
    orpc.homework.listToReview.queryOptions({ input: { limit: SHOWN_WORKS }, staleTime: 0 }),
  );

  if (data.items.length === 0) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("review.empty.title")}
      </Typography>
    );
  }
  return (
    <>
      <LinkRows>
        {data.items.map(({ id, homework, studentName, submittedAt, isLate }) => (
          <LinkRow
            key={id}
            href={getWorkPath(homework.id, id)}
            title={homework.title}
            description={`${studentName} · ${format.dateTime(submittedAt, "dateTime")}`}
          >
            {isLate && <Badge variant="destructive">{t("status.late")}</Badge>}
          </LinkRow>
        ))}
      </LinkRows>
      {data.nextCursor !== null && (
        <Typography variant="text-sm" color="muted">
          {t("review.more")}
        </Typography>
      )}
    </>
  );
}

ReviewSummary.Skeleton = LinkRows.Skeleton;
