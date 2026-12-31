import type { BoardKindType } from "@workspace/contract/board/board.schema";
import { orpc } from "@/shared/orpc/orpc.client";

export function boardListQuery(kind: BoardKindType) {
  return orpc.board.list.infiniteOptions({
    input: (cursor: string | undefined) => ({ kind, cursor }),
    initialPageParam: undefined,
    getNextPageParam: ({ nextCursor }) => nextCursor,
    staleTime: 0,
  });
}
