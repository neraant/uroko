"use client";

import { useQuery, useQueryClient, useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { ExampleItem } from "@/module/example/components/example-item";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";
import { useChannel } from "@/shared/realtime/use-channel";

const SKELETON_ROWS = 3;

export function ExampleList() {
  use(browser());
  const t = useTranslations("example.list");
  const toErrorMessage = useErrorMessage();
  const list = useSuspenseInfiniteQuery(
    orpc.example.list.infiniteOptions({
      input: (cursor: string | undefined) => ({ cursor }),
      initialPageParam: undefined,
      getNextPageParam: ({ nextCursor }) => nextCursor,
    }),
  );
  const queryClient = useQueryClient();
  const { data: scope } = useQuery(orpc.auth.me.queryOptions());
  const refresh = () => queryClient.invalidateQueries({ queryKey: orpc.example.list.key() });
  useChannel(scope && `user:${scope.workspace.userId}`, {
    onEvent: ({ type }) => type === "example.changed" && void refresh(),
    onSync: () => void refresh(),
  });
  const examples = list.data.pages.flatMap((page) => page.items);

  return (
    <Column>
      {examples.length === 0 && (
        <Typography variant="text-sm" color="muted">
          {t("empty")}
        </Typography>
      )}
      {examples.length > 0 && (
        <Column as="ul" gap="sm">
          {examples.map((example) => (
            <ExampleItem key={example.id} example={example} />
          ))}
        </Column>
      )}
      {list.isError && (
        <>
          <FormError>{toErrorMessage(list.error)}</FormError>
          <Button
            variant="outline"
            className="self-center"
            disabled={list.isFetching}
            onClick={() => (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())}
          >
            {t("retry")}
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
          {t("loadMore")}
        </Button>
      )}
    </Column>
  );
}

function ExampleListSkeleton() {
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

ExampleList.Skeleton = ExampleListSkeleton;
