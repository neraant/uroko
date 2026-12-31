"use client";

import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import type { BoardKindType, BoardListItemType } from "@workspace/contract/board/board.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { BoardLoadMore } from "@/module/board/components/board-load-more";
import { boardListQuery } from "@/module/board/utils/board-list.query";

const SKELETON_ROWS = 3;

type BoardPickerProps = {
  kind: BoardKindType;
  attachedIds: string[];
  isPending: boolean;
  onPick: (board: BoardListItemType) => void;
};

export function BoardPicker({ kind, attachedIds, isPending, onPick }: BoardPickerProps) {
  const t = useTranslations("board.lesson.add");
  const list = useSuspenseInfiniteQuery(boardListQuery(kind));
  const boards = list.data.pages.flatMap((page) => page.items);

  return (
    <Column>
      {boards.length === 0 && (
        <Typography variant="text-sm" color="muted">
          {t(`empty.${kind}`)}
        </Typography>
      )}
      {boards.length > 0 && (
        <Column as="ul" gap="sm">
          {boards.map((board) => (
            <li key={board.id}>
              <Button
                variant="outline"
                className="h-auto w-full justify-between py-2 text-left whitespace-normal"
                disabled={isPending || attachedIds.includes(board.id)}
                onClick={() => onPick(board)}
              >
                <span className="min-w-0 break-words">{board.name}</span>
                {attachedIds.includes(board.id) && <span className="shrink-0 font-normal">{t("alreadyAdded")}</span>}
              </Button>
            </li>
          ))}
        </Column>
      )}
      <BoardLoadMore list={list} />
    </Column>
  );
}

function BoardPickerSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </Column>
  );
}

BoardPicker.Skeleton = BoardPickerSkeleton;
