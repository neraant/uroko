import type {
  BoardCompactionRepositoryType,
  BoardTransactionType,
} from "#src/module/board/application/port/board.port";
import { isLogLong } from "#src/module/board/domain/board-size";
import { mergeChanges } from "#src/module/board/domain/board-document";

export class BoardCompactor {
  constructor(private readonly transaction: BoardTransactionType) {}

  async compact(id: string): Promise<void> {
    await this.transaction(async ({ boards }) => {
      if (!(await boards.lock(id, { skipLocked: false }))) {
        return;
      }
      await mergeLog(boards, id);
    });
  }

  async compactIfLong(id: string): Promise<void> {
    await this.transaction(async ({ boards }) => {
      if ((await boards.lock(id, { skipLocked: true })) && isLogLong(await boards.measure(id))) {
        await mergeLog(boards, id);
      }
    });
  }
}

async function mergeLog(boards: BoardCompactionRepositoryType, id: string): Promise<void> {
  const log = await boards.takeLog(id);
  if (log.length === 0) {
    return;
  }
  const state = await boards.findState(id);
  await boards.saveState(id, mergeChanges(state ? [state, ...log] : log));
}
