"use client";

import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import dynamic from "next/dynamic";
import { type ReactNode, use } from "react";
import { browser } from "react-dom";
import { boardContentQuery } from "@/module/board/utils/board.transport";
import type { PendingImageType } from "@/module/board/utils/use-pending-image";
import { orpc } from "@/shared/orpc/orpc.client";

const BoardEditor = dynamic(
  () => import("@/module/board/components/board-editor").then(({ BoardEditor }) => BoardEditor),
  { ssr: false, loading: () => <BoardSkeleton /> },
);

type BoardProps = {
  id: string;
  panelAction?: ReactNode;
  pendingImage?: PendingImageType;
};

export function Board({ id, panelAction, pendingImage }: BoardProps) {
  use(browser());
  const queryClient = useQueryClient();
  const { data: board } = useSuspenseQuery(orpc.board.get.queryOptions({ input: { id } }));
  const { data: content, dataUpdatedAt } = useSuspenseQuery(boardContentQuery(id));

  return (
    <BoardEditor
      key={dataUpdatedAt}
      board={board}
      content={content}
      panelAction={panelAction}
      pendingImage={pendingImage}
      onReload={() => queryClient.refetchQueries({ queryKey: orpc.board.key() })}
    />
  );
}

function BoardSkeleton() {
  return (
    <Column className="flex-1" aria-hidden>
      <Skeleton className="h-8 w-48" />
      <Skeleton className="min-h-96 flex-1" />
    </Column>
  );
}

Board.Skeleton = BoardSkeleton;
