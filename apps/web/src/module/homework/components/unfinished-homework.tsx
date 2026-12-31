"use client";

import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { HomeworkWorkStatus } from "@workspace/contract/homework/homework.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Badge } from "@workspace/design-system/components/ui/badge";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useFormatter, useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { LinkCard } from "@/module/homework/components/link-card";
import { ListPages } from "@/module/homework/components/list-pages";
import { SubmissionBadge } from "@/module/homework/components/submission-badge";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

const PAGE_SIZE = 5;

export function UnfinishedHomework() {
  use(browser());
  const t = useTranslations("homework");
  const format = useFormatter();
  const list = useSuspenseInfiniteQuery(
    orpc.homework.listUnfinished.infiniteOptions({
      input: (cursor: string | undefined) => ({ cursor, limit: PAGE_SIZE }),
      initialPageParam: undefined,
      staleTime: 0,
      getNextPageParam: ({ nextCursor }) => nextCursor,
    }),
  );
  const items = list.data.pages.flatMap((page) => page.items);

  if (items.length === 0) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("unfinished.empty")}
      </Typography>
    );
  }
  return (
    <ListPages list={list}>
      {items.map(({ id, title, tutorName, dueAt, status, isOverdue }) => (
        <LinkCard
          key={id}
          href={`${routes.homework}/${id}`}
          title={title}
          details={[
            t("mine.from", { name: tutorName }),
            dueAt ? t("list.due", { date: format.dateTime(dueAt, "dateTime") }) : "",
          ]}
          className={getHighlight({ isOverdue, needsChanges: status === HomeworkWorkStatus.NeedsChanges })}
        >
          {isOverdue ? (
            <Badge variant="destructive">{t("unfinished.overdue")}</Badge>
          ) : (
            <SubmissionBadge status={status} isLate={false} />
          )}
        </LinkCard>
      ))}
    </ListPages>
  );
}

function getHighlight({ isOverdue, needsChanges }: { isOverdue: boolean; needsChanges: boolean }): string | undefined {
  if (isOverdue) {
    return "border-destructive";
  }
  return needsChanges ? "border-coral" : undefined;
}

function UnfinishedHomeworkSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Skeleton className="h-24 w-full rounded-2xl" />
    </Column>
  );
}

UnfinishedHomework.Skeleton = UnfinishedHomeworkSkeleton;
