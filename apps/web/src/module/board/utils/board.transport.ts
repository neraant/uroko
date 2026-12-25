import { ORPCError } from "@orpc/client";
import { queryOptions } from "@tanstack/react-query";
import { MAX_BOARD_CHANGE_BYTES } from "@workspace/contract/board/board.schema";
import * as Y from "yjs";
import { fromBase64, toBase64 } from "@/module/board/utils/base64";
import type { BoardTransportType } from "@/module/board/utils/board-sync";
import { orpc } from "@/shared/orpc/orpc.client";

const TOO_MANY_REQUESTS = 429;
const SERVER_ERROR = 500;

async function readBoard(id: string, stateVector?: Uint8Array): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  const stream = await orpc.board.read.call({ id, stateVector: stateVector && toBase64(stateVector) });
  for await (const { part } of stream) {
    parts.push(fromBase64(part));
  }
  return new Uint8Array(await new Blob(parts as BlobPart[]).arrayBuffer());
}

/** Only the content a board opens with. After that the document on the screen is the newest. */
export function boardContentQuery(id: string) {
  return queryOptions({
    queryKey: [...orpc.board.read.key({ input: { id } }), "opening"],
    queryFn: () => readBoard(id),
    staleTime: Infinity,
    gcTime: 0,
  });
}

export function createBoardTransport(id: string): BoardTransportType {
  return {
    load: (stateVector) => readBoard(id, stateVector),
    save: async (change) => {
      await orpc.board.save.call({ id, change: toBase64(change) });
    },
    isRejection: (error) =>
      error instanceof ORPCError && error.status < SERVER_ERROR && error.status !== TOO_MANY_REQUESTS,
    maxChangeBytes: MAX_BOARD_CHANGE_BYTES,
  };
}

export function createBoardDocument(content: Uint8Array): Y.Doc {
  const doc = new Y.Doc();
  if (content.byteLength > 0) {
    Y.applyUpdate(doc, content);
  }
  return doc;
}
