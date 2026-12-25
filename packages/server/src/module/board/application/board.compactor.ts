import type { BoardTransactionType } from "#src/module/board/application/port/board.port";
import type { BoardSizeType } from "#src/module/board/domain/board-size";
import { mergeChanges } from "#src/module/board/domain/board-document";

export class BoardCompactor {
  constructor(private readonly transaction: BoardTransactionType) {}

  async compact(id: string, isNeeded: (size: BoardSizeType) => boolean): Promise<void> {
    await this.transaction(async ({ boards }) => {
      const board = await boards.lockState(id);
      if (!board || !isNeeded(await boards.measure(id))) {
        return;
      }
      const log = await boards.takeLog(id);
      await boards.saveState(id, mergeChanges(board.state ? [board.state, ...log] : log));
    });
  }
}
