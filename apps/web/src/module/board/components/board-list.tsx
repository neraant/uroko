"use client";

import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { BoardKind, type BoardKindType } from "@workspace/contract/board/board.schema";
import { BoardIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { BoardItem } from "@/module/board/components/board-item";
import { BoardLoadMore } from "@/module/board/components/board-load-more";
import { CreateBoardButton } from "@/module/board/components/create-board-button";
import { boardListQuery } from "@/module/board/utils/board-list.query";

const SKELETON_ROWS = 3;

type BoardListProps = {
  kind: BoardKindType;
};

export function BoardList({ kind }: BoardListProps) {
  use(browser());
  const t = useTranslations("board");
  const list = useSuspenseInfiniteQuery(boardListQuery(kind));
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
      <BoardLoadMore list={list} />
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
