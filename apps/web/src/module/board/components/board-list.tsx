"use client";

import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { BoardKind, type BoardKindType } from "@workspace/contract/board/board.schema";
import { BoardIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { BoardItem } from "@/module/board/components/board-item";
import { CreateBoardButton } from "@/module/board/components/create-board-button";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

const SKELETON_ROWS = 3;

type BoardListProps = {
  kind: BoardKindType;
};

export function BoardList({ kind }: BoardListProps) {
  use(browser());
  const t = useTranslations("board");
  const toErrorMessage = useErrorMessage();
  const list = useSuspenseInfiniteQuery(
    orpc.board.list.infiniteOptions({
      input: (cursor: string | undefined) => ({ kind, cursor }),
      initialPageParam: undefined,
      getNextPageParam: ({ nextCursor }) => nextCursor,
      staleTime: 0,
    }),
  );
  const boards = list.data.pages.flatMap((page) => page.items);

  return (
    <Column>
      {boards.length === 0 && (
        <EmptyState
          illustration={<BoardIllustration />}
          title={t(`library.empty.${kind}.title`)}
          description={t(`library.empty.${kind}.description`)}
          actions={kind === BoardKind.Board && <CreateBoardButton label={t("library.empty.board.action")} />}
        />
      )}
      {boards.length > 0 && (
        <Column as="ul" gap="sm">
          {boards.map((board) => (
            <BoardItem key={board.id} board={board} />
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
            {t("library.retry")}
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
          {t("library.loadMore")}
        </Button>
      )}
    </Column>
  );
}

function BoardListSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Card key={index}>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-5 w-32" />
        </Card>
      ))}
    </Column>
  );
}

BoardList.Skeleton = BoardListSkeleton;
