"use client";

import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { HomeworkView, type HomeworkViewType } from "@workspace/contract/homework/homework.schema";
import { HomeworkIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { HomeworkItem } from "@/module/homework/components/homework-item";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

const SKELETON_ROWS = 3;

const viewTexts = {
  [HomeworkView.Assigned]: "list",
  [HomeworkView.Draft]: "drafts",
  [HomeworkView.Template]: "library",
} as const;

type HomeworkListProps = {
  view: HomeworkViewType;
};

export function HomeworkList({ view }: HomeworkListProps) {
  use(browser());
  const t = useTranslations("homework");
  const toErrorMessage = useErrorMessage();
  const list = useSuspenseInfiniteQuery(
    orpc.homework.list.infiniteOptions({
      input: (cursor: string | undefined) => ({ view, cursor }),
      initialPageParam: undefined,
      getNextPageParam: ({ nextCursor }) => nextCursor,
    }),
  );
  const items = list.data.pages.flatMap((page) => page.items);

  if (items.length === 0) {
    return (
      <EmptyState
        illustration={<HomeworkIllustration />}
        title={t(`${viewTexts[view]}.empty.title`)}
        description={t(`${viewTexts[view]}.empty.description`)}
      />
    );
  }

  return (
    <Column>
      <Column as="ul" gap="sm">
        {items.map((homework) => (
          <HomeworkItem key={homework.id} homework={homework} />
        ))}
      </Column>
      {list.isError && (
        <>
          <FormError>{toErrorMessage(list.error)}</FormError>
          <Button
            variant="outline"
            className="self-center"
            disabled={list.isFetching}
            onClick={() => (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())}
          >
            {t("list.retry")}
          </Button>
        </>
      )}
      {list.hasNextPage && !list.isError && (
        <Button
          variant="outline"
          className="self-center"
          disabled={list.isFetching}
          onClick={() => list.fetchNextPage()}
        >
          {t("list.loadMore")}
        </Button>
      )}
    </Column>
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
