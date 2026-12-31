"use client";

import { BoardKind } from "@workspace/contract/board/board.schema";
import { Suspense } from "react";
import { BoardList } from "@/module/board/components/board-list";

export default function Page() {
  return (
    <Suspense fallback={<BoardList.Skeleton />}>
      <BoardList kind={BoardKind.Template} />
    </Suspense>
  );
}
