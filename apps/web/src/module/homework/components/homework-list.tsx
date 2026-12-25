"use client";

import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { HomeworkView, type HomeworkViewType } from "@workspace/contract/homework/homework.schema";
import { HomeworkIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useTranslations } from "next-intl";
import { type ReactNode, use } from "react";
import { browser } from "react-dom";
import { HomeworkItem } from "@/module/homework/components/homework-item";
import { ListPages } from "@/module/homework/components/list-pages";
import { orpc } from "@/shared/orpc/orpc.client";

const SKELETON_ROWS = 3;

const viewTexts = {
  [HomeworkView.Assigned]: "list",
  [HomeworkView.Draft]: "drafts",
  [HomeworkView.Template]: "library",
} as const;

type HomeworkListProps = {
  view: HomeworkViewType;
  studentId?: string;
  lessonId?: string;
  empty?: ReactNode;
};

export function HomeworkList({ view, studentId, lessonId, empty }: HomeworkListProps) {
  use(browser());
  const t = useTranslations("homework");
  const list = useSuspenseInfiniteQuery(
    orpc.homework.list.infiniteOptions({
      input: (cursor: string | undefined) => ({ view, studentId, lessonId, cursor }),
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
          title={t(`${viewTexts[view]}.empty.title`)}
          description={t(`${viewTexts[view]}.empty.description`)}
        />
      )
    );
  }

  return (
    <ListPages list={list}>
      {items.map((homework) => (
        <HomeworkItem key={homework.id} homework={homework} />
      ))}
    </ListPages>
  );
}

function HomeworkListSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Card key={index}>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-5 w-24" />
        </Card>
      ))}
    </Column>
  );
}

HomeworkList.Skeleton = HomeworkListSkeleton;
