"use client";

import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { HomeworkIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Row } from "@workspace/design-system/components/layout/row";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { useFormatter, useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { HomeworkList } from "@/module/homework/components/homework-list";
import { LinkCard } from "@/module/homework/components/link-card";
import { ListPages } from "@/module/homework/components/list-pages";
import { getWorkPath } from "@/module/homework/utils/work.path";
import { orpc } from "@/shared/orpc/orpc.client";

export function ReviewQueue() {
  use(browser());
  const t = useTranslations("homework");
  const format = useFormatter();
  const list = useSuspenseInfiniteQuery(
    orpc.homework.listToReview.infiniteOptions({
      input: (cursor: string | undefined) => ({ cursor }),
      initialPageParam: undefined,
      getNextPageParam: ({ nextCursor }) => nextCursor,
      staleTime: 0,
    }),
  );
  const items = list.data.pages.flatMap((page) => page.items);

  if (items.length === 0) {
    return (
      <EmptyState
        illustration={<HomeworkIllustration />}
        title={t("review.empty.title")}
        description={t("review.empty.description")}
      />
    );
  }

  return (
    <ListPages list={list}>
      {items.map(({ id, homework, studentName, submittedAt, isLate, isReviewStarted }) => (
        <LinkCard
          key={id}
          href={getWorkPath(homework.id, id)}
          title={homework.title}
          details={[studentName, t("review.submittedAt", { date: format.dateTime(submittedAt, "dateTime") })]}
        >
          <Row gap="xs">
            {isReviewStarted && <Badge variant="info">{t("review.started")}</Badge>}
            {isLate && <Badge variant="destructive">{t("status.late")}</Badge>}
          </Row>
        </LinkCard>
      ))}
    </ListPages>
  );
}

ReviewQueue.Skeleton = HomeworkList.Skeleton;
