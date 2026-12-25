import { useEffect, useState } from "react";
import type * as Y from "yjs";
import { createBoardTransport } from "@/module/board/utils/board.transport";
import { BoardSync, type BoardSyncStateType } from "@/module/board/utils/board-sync";

export function useBoardSync(id: string, doc: Y.Doc): BoardSyncStateType {
  const [state, setState] = useState<BoardSyncStateType>({ status: "saved" });

  useEffect(() => {
    const sync = new BoardSync(doc, createBoardTransport(id), setState);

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

  return state;
}
