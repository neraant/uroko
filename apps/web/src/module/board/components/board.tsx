"use client";

import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Button } from "@workspace/design-system/components/ui/button";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { cn } from "@workspace/design-system/lib/utils";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { use, useState } from "react";
import { browser } from "react-dom";
import { BoardStatus } from "@/module/board/components/board-status";
import { boardContentQuery, createBoardDocument } from "@/module/board/utils/board.transport";
import { useBoardSync } from "@/module/board/utils/use-board-sync";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

const BoardCanvas = dynamic(
  () => import("@/module/board/components/board-canvas").then(({ BoardCanvas }) => BoardCanvas),
  { ssr: false, loading: () => <Skeleton className="flex-1" /> },
);

const CALM_LOOK = cn(
  "[&_.excalidraw]:[--color-primary:var(--primary)]!",
  "[&_.excalidraw]:[--color-primary-darker:var(--primary)]!",
  "[&_.excalidraw]:[--color-primary-darkest:var(--primary)]!",
  "[&_.excalidraw]:[--color-primary-hover:var(--primary)]!",
  "[&_.excalidraw]:[--color-primary-light:var(--accent)]!",
  "[&_.excalidraw]:[--color-surface-primary-container:var(--accent)]!",
  "[&_.excalidraw]:[--color-on-primary-container:var(--accent-foreground)]!",
  "[&_.excalidraw]:[--ui-font:var(--font-sans)]!",
  "[&_.sidebar-trigger]:hidden!",
);

type BoardProps = {
  id: string;
};

export function Board({ id }: BoardProps) {
  use(browser());
  const queryClient = useQueryClient();
  const { data: content, dataUpdatedAt } = useSuspenseQuery(boardContentQuery(id));

  return (
    <BoardEditor
      key={dataUpdatedAt}
      id={id}
      content={content}
      onReload={() => queryClient.refetchQueries({ queryKey: orpc.board.key() })}
    />
  );
}

type BoardEditorProps = BoardProps & {
  content: Uint8Array;
  onReload: VoidFunction;
};

function BoardEditor({ id, content, onReload }: BoardEditorProps) {
  const t = useTranslations("board.card");
  const toErrorMessage = useErrorMessage();
  const { data: board } = useSuspenseQuery(orpc.board.get.queryOptions({ input: { id } }));
  const [doc] = useState(() => createBoardDocument(content));
  const sync = useBoardSync(id, doc);

  return (
    <Column className="flex-1">
      <Row justify="between">
        <Typography as="h1" variant="heading-md" className="min-w-0 break-words">
          {board.name}
        </Typography>
        <BoardStatus status={sync.status} />
      </Row>
      {sync.status === "rejected" && (
        <Banner
          variant="destructive"
          title={toErrorMessage(sync.error)}
          actions={
            <Button size="sm" variant="outline" onClick={onReload}>
              {t("reload")}
            </Button>
          }
        >
          {t("notSaved")}
        </Banner>
      )}
      <Column className="relative min-h-96 flex-1">
        <Column className={cn("absolute inset-0 overflow-hidden rounded-lg border", CALM_LOOK)}>
          <BoardCanvas doc={doc} isReadOnly={!board.canDraw || sync.status === "rejected"} />
        </Column>
      </Column>
    </Column>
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
