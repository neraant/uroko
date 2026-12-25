"use client";

import { Column } from "@workspace/design-system/components/layout/column";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { cn } from "@workspace/design-system/lib/utils";
import dynamic from "next/dynamic";
import { useState } from "react";
import * as Y from "yjs";

const BoardCanvas = dynamic(
  () => import("@/module/board/components/board-canvas").then(({ BoardCanvas }) => BoardCanvas),
  { ssr: false, loading: BoardSkeleton },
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

export function Board() {
  const [doc] = useState(() => new Y.Doc());

  return (
    <Column className="relative min-h-96 flex-1">
      <Column className={cn("absolute inset-0 overflow-hidden rounded-lg border", CALM_LOOK)}>
        <BoardCanvas doc={doc} />
      </Column>
    </Column>
  );
}

function BoardSkeleton() {
  return <Skeleton className="min-h-96 flex-1" />;
}

Board.Skeleton = BoardSkeleton;
