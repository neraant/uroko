import { randomUUID } from "node:crypto";
import type { BoardDtoType, CopyBoardInputType } from "@workspace/contract/board/board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardCopyTransactionType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";
import { mergeChanges } from "#src/module/board/domain/board-document";
import { FileTarget } from "#src/shared/file/file.port";

export class CopyBoardUseCase {
  constructor(private readonly transaction: BoardCopyTransactionType) {}

  async execute({ workspace }: ScopeType, { id, name, kind }: CopyBoardInputType): Promise<BoardDtoType> {
    const tutorId = workspace.userId;
    const copy = { id: randomUUID(), kind, name };
    await this.transaction(async ({ boards, files }) => {
      if (!(await boards.lockOfTutor({ id, tutorId }))) {
        throw BoardErrors.notFound();
      }

      const state = mergeChanges(await boards.listChanges(id));
      await boards.insert({ ...copy, tutorId, state });
      await files.copyFiles({ type: FileTarget.Board, id }, { type: FileTarget.Board, id: copy.id });
    });
    return { ...copy, canDraw: true };
  }
}
