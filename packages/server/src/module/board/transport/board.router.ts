import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { boardContract } from "@workspace/contract/board/board.contract";
import type { BoardPartType } from "@workspace/contract/board/board.schema";
import type { AddBoardImageUseCase } from "#src/module/board/application/add-board-image.use-case";
import type { AttachBoardUseCase } from "#src/module/board/application/attach-board.use-case";
import type { CopyBoardUseCase } from "#src/module/board/application/copy-board.use-case";
import type { CreateBoardUseCase } from "#src/module/board/application/create-board.use-case";
import type { DeleteBoardUseCase } from "#src/module/board/application/delete-board.use-case";
import type { DetachBoardUseCase } from "#src/module/board/application/detach-board.use-case";
import type { GetBoardDrawingUseCase } from "#src/module/board/application/get-board-drawing.use-case";
import type { GetBoardUseCase } from "#src/module/board/application/get-board.use-case";
import type { ListBoardsUseCase } from "#src/module/board/application/list-boards.use-case";
import type { ListLessonBoardsUseCase } from "#src/module/board/application/list-lesson-boards.use-case";
import type { ReadBoardUseCase } from "#src/module/board/application/read-board.use-case";
import type { RenameBoardUseCase } from "#src/module/board/application/rename-board.use-case";
import type { SaveBoardChangeUseCase } from "#src/module/board/application/save-board-change.use-case";
import type { SetBoardDrawingUseCase } from "#src/module/board/application/set-board-drawing.use-case";
import type { UpdateLessonBoardUseCase } from "#src/module/board/application/update-lesson-board.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const PART_BYTES = 1024 * 1024;

const os = implement(boardContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

type BoardRouterDepsType = {
  listBoards: ListBoardsUseCase;
  createBoard: CreateBoardUseCase;
  getBoard: GetBoardUseCase;
  renameBoard: RenameBoardUseCase;
  copyBoard: CopyBoardUseCase;
  deleteBoard: DeleteBoardUseCase;
  readBoard: ReadBoardUseCase;
  saveBoardChange: SaveBoardChangeUseCase;
  addBoardImage: AddBoardImageUseCase;
  listLessonBoards: ListLessonBoardsUseCase;
  attachBoard: AttachBoardUseCase;
  updateLessonBoard: UpdateLessonBoardUseCase;
  detachBoard: DetachBoardUseCase;
  getBoardDrawing: GetBoardDrawingUseCase;
  setBoardDrawing: SetBoardDrawingUseCase;
};

export function createBoardRouter({
  listBoards,
  createBoard,
  getBoard,
  renameBoard,
  copyBoard,
  deleteBoard,
  readBoard,
  saveBoardChange,
  addBoardImage,
  listLessonBoards,
  attachBoard,
  updateLessonBoard,
  detachBoard,
  getBoardDrawing,
  setBoardDrawing,
}: BoardRouterDepsType) {
  const tutorOs = os.use(requireWorkspaceRole(UserRole.Tutor));

  return os.router({
    list: tutorOs.list.handler(({ input, context }) => listBoards.execute(context.scope, input)),
    create: tutorOs.create.handler(({ input, context }) => createBoard.execute(context.scope, input)),
    get: os.get.handler(({ input, context }) => getBoard.execute(context.scope, input)),
    rename: tutorOs.rename.handler(({ input, context }) => renameBoard.execute(context.scope, input)),
    copy: tutorOs.copy.handler(({ input, context }) => copyBoard.execute(context.scope, input)),
    delete: tutorOs.delete.handler(({ input, context }) => deleteBoard.execute(context.scope, input)),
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
    listInLesson: os.listInLesson.handler(({ input, context }) => listLessonBoards.execute(context.scope, input)),
    attach: tutorOs.attach.handler(({ input, context }) => attachBoard.execute(context.scope, input)),
    updateInLesson: tutorOs.updateInLesson.handler(({ input, context }) =>
      updateLessonBoard.execute(context.scope, input),
    ),
    detach: tutorOs.detach.handler(({ input, context }) => detachBoard.execute(context.scope, input)),
    getDrawing: tutorOs.getDrawing.handler(({ input, context }) => getBoardDrawing.execute(context.scope, input)),
    setDrawing: tutorOs.setDrawing.handler(({ input, context }) => setBoardDrawing.forEveryone(context.scope, input)),
    setStudentDrawing: tutorOs.setStudentDrawing.handler(({ input, context }) =>
      setBoardDrawing.forStudent(context.scope, input),
    ),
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
