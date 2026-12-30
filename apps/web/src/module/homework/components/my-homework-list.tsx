"use client";

import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { HomeworkIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { LinkCard } from "@/module/homework/components/link-card";
import { ListPages } from "@/module/homework/components/list-pages";
import { SubmissionBadge } from "@/module/homework/components/submission-badge";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type MyHomeworkListProps = {
  lessonId?: string;
  empty?: ReactNode;
};

export function MyHomeworkList({ lessonId, empty }: MyHomeworkListProps) {
  const t = useTranslations("homework");
  const format = useFormatter();
  const list = useSuspenseInfiniteQuery(
    orpc.homework.listMine.infiniteOptions({
      input: (cursor: string | undefined) => ({ cursor, lessonId }),
      initialPageParam: undefined,
      getNextPageParam: ({ nextCursor }) => nextCursor,
    }),
  );
  const items = list.data.pages.flatMap((page) => page.items);

  if (items.length === 0) {
    return (
      empty ?? (
        <EmptyState
          illustration={<HomeworkIllustration />}
          title={t("list.empty.title")}
          description={t("list.empty.description")}
        />
      )
    );
  }

  return (
    <ListPages list={list}>
      {items.map(({ id, title, tutorName, dueAt, status, isLate }) => (
        <LinkCard
          key={id}
          href={`${routes.homework}/${id}`}
          title={title}
          details={[
            t("mine.from", { name: tutorName }),
            dueAt ? t("list.due", { date: format.dateTime(dueAt, "dateTime") }) : "",
          ]}
        >
          <SubmissionBadge status={status} isLate={isLate} />
        </LinkCard>
      ))}
    </ListPages>
  );
}
