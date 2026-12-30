import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { boardContract } from "@workspace/contract/board/board.contract";
import type { BoardPartType } from "@workspace/contract/board/board.schema";
import type { AddBoardImageUseCase } from "#src/module/board/application/add-board-image.use-case";
import type { CreateBoardUseCase } from "#src/module/board/application/create-board.use-case";
import type { GetBoardUseCase } from "#src/module/board/application/get-board.use-case";
import type { ReadBoardUseCase } from "#src/module/board/application/read-board.use-case";
import type { SaveBoardChangeUseCase } from "#src/module/board/application/save-board-change.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const PART_BYTES = 1024 * 1024;

const os = implement(boardContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

type BoardRouterDepsType = {
  createBoard: CreateBoardUseCase;
  getBoard: GetBoardUseCase;
  readBoard: ReadBoardUseCase;
  saveBoardChange: SaveBoardChangeUseCase;
  addBoardImage: AddBoardImageUseCase;
};

export function createBoardRouter({
  createBoard,
  getBoard,
  readBoard,
  saveBoardChange,
  addBoardImage,
}: BoardRouterDepsType) {
  return os.router({
    create: os
      .use(requireWorkspaceRole(UserRole.Tutor))
      .create.handler(({ input, context }) => createBoard.execute(context.scope, input)),
    get: os.get.handler(({ input, context }) => getBoard.execute(context.scope, input)),
    read: os.read.handler(async ({ input: { id, stateVector }, context }) => {
      const sync = await readBoard.execute(context.scope, {
        id,
        stateVector: stateVector === undefined ? undefined : Buffer.from(stateVector, "base64"),
      });
      return streamParts(sync);
    }),
    save: os.save.handler(({ input: { id, change, cursor }, context }) =>
      saveBoardChange.execute(context.scope, {
        id,
        change: change === undefined ? undefined : Buffer.from(change, "base64"),
        cursor,
      }),
    ),
    addImage: os.addImage.handler(({ input, context }) => addBoardImage.execute(context.scope, input)),
  });
}

// Vercel limits an ordinary response to 4.5 MB, but not a streamed one.
async function* streamParts(sync: { change: Uint8Array; stateVector: Uint8Array }): AsyncGenerator<BoardPartType> {
  const change = Buffer.from(sync.change);
  const stateVector = Buffer.from(sync.stateVector).toString("base64");
  for (let start = 0; start < change.byteLength; start += PART_BYTES) {
    yield await Promise.resolve({
      part: change.subarray(start, start + PART_BYTES).toString("base64"),
      stateVector,
    });
  }
}
