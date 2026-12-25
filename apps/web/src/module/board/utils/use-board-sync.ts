import { useQueryClient } from "@tanstack/react-query";
import { BOARD_CHANGED_EVENT, boardChangedDataSchema, getBoardChannel } from "@workspace/contract/board/board.schema";
import { useEffect, useRef, useState } from "react";
import type * as Y from "yjs";
import { fromBase64 } from "@/module/board/utils/base64";
import { createBoardTransport } from "@/module/board/utils/board.transport";
import { BoardSync, type BoardSyncStateType } from "@/module/board/utils/board-sync";
import { orpc } from "@/shared/orpc/orpc.client";
import { useChannel } from "@/shared/realtime/use-channel";

export function useBoardSync(id: string, doc: Y.Doc): BoardSyncStateType {
  const queryClient = useQueryClient();
  const [state, setState] = useState<BoardSyncStateType>({ status: "saved" });
  const syncRef = useRef<BoardSync>(null);

  useEffect(() => {
    const sync = new BoardSync(doc, createBoardTransport(id), setState);
    syncRef.current = sync;

    function warnAboutUnsent(event: BeforeUnloadEvent) {
      if (sync.hasUnsent) {
        event.preventDefault();
      }
    }

    window.addEventListener("beforeunload", warnAboutUnsent);
    return () => {
      sync.close();
      if (!sync.hasUnsent) {
        window.removeEventListener("beforeunload", warnAboutUnsent);
      }
    };
  }, [id, doc]);

  useChannel(getBoardChannel(id), {
    onSync: () => {
      void syncRef.current?.refresh();
      void queryClient.invalidateQueries({ queryKey: orpc.board.get.key({ input: { id } }) });
    },
    onEvent: ({ type, data }) => {
      if (type !== BOARD_CHANGED_EVENT) {
        return;
      }
      const { change } = boardChangedDataSchema.parse(data);
      if (change === null) {
        void syncRef.current?.refresh();
      } else {
        syncRef.current?.receive(fromBase64(change));
      }
    },
  });

  return state;
}
