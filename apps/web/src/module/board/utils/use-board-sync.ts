import { useQueryClient } from "@tanstack/react-query";
import { BOARD_CHANGED_EVENT, boardChangedDataSchema, getBoardChannel } from "@workspace/contract/board/board.schema";
import { BOARD_RIGHTS_CHANGED_EVENT } from "@workspace/contract/board/lesson-board.schema";
import { useEffect, useRef, useState } from "react";
import type * as Y from "yjs";
import { fromBase64 } from "@/module/board/utils/base64";
import { createBoardTransport, sendCursorOnUnload } from "@/module/board/utils/board.transport";
import { BoardCursors } from "@/module/board/utils/board-cursors";
import { BoardSync, type BoardSyncStateType } from "@/module/board/utils/board-sync";
import { orpc } from "@/shared/orpc/orpc.client";
import { useChannel } from "@/shared/realtime/use-channel";

export function useBoardSync(
  id: string,
  doc: Y.Doc,
  { keepWhenHidden }: { keepWhenHidden: boolean },
): BoardSyncStateType & { cursors: BoardCursors } {
  const queryClient = useQueryClient();
  const [state, setState] = useState<BoardSyncStateType>({ status: "saved" });
  const syncRef = useRef<BoardSync>(null);
  const [cursors] = useState(() => new BoardCursors());

  useEffect(() => {
    const sync = new BoardSync(doc, createBoardTransport(id), setState);
    syncRef.current = sync;
    cursors.connect((cursor) => sync.sendCursor(cursor));

    function warnAboutUnsent(event: BeforeUnloadEvent) {
      if (sync.hasUnsent) {
        event.preventDefault();
      }
    }

    const leave = () => cursors.leave((cursor) => sendCursorOnUnload(id, cursor));
    window.addEventListener("beforeunload", warnAboutUnsent);
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      cursors.leave();
      sync.close();
      if (!sync.hasUnsent) {
        window.removeEventListener("beforeunload", warnAboutUnsent);
      }
    };
  }, [id, doc, cursors]);

  function refreshRights() {
    void queryClient.invalidateQueries({ queryKey: orpc.board.get.key({ input: { id } }) });
    void queryClient.invalidateQueries({ queryKey: orpc.board.getDrawing.key({ input: { id } }) });
  }

  useChannel(getBoardChannel(id), {
    keepWhenHidden,
    onSync: () => {
      void syncRef.current?.refresh();
      cursors.announce();
      refreshRights();
    },
    onEvent: ({ type, data }) => {
      if (type === BOARD_RIGHTS_CHANGED_EVENT) {
        refreshRights();
      }
      if (type !== BOARD_CHANGED_EVENT) {
        return;
      }
      const { change, cursor } = boardChangedDataSchema.parse(data);
      if (cursor) {
        cursors.receive(cursor);
      }
      if (change === null) {
        void syncRef.current?.refresh();
      } else if (change !== undefined) {
        syncRef.current?.receive(fromBase64(change));
      }
    },
  });

  return { ...state, cursors };
}
