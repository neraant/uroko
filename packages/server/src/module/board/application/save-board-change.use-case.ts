import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { requireOwnBoard } from "#src/module/board/application/board.access";
import type { BoardCompactor } from "#src/module/board/application/board.compactor";
import type { BoardRepositoryType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";
import { requireValidChange } from "#src/module/board/domain/board-document";
import { type BoardSizeType, canFit, isLogLong, MAX_CHANGE_BYTES } from "#src/module/board/domain/board-size";
import type { LoggerType } from "#src/shared/log/app.logger";

export class SaveBoardChangeUseCase {
  constructor(
    private readonly boards: BoardRepositoryType,
    private readonly compactor: BoardCompactor,
    private readonly logger: LoggerType,
  ) {}

  async execute(scope: ScopeType, { id, change }: { id: string; change: Uint8Array }): Promise<void> {
    if (change.byteLength > MAX_CHANGE_BYTES) {
      throw BoardErrors.changeTooLarge();
    }
    requireValidChange(change);
    await requireOwnBoard(this.boards, scope, id);

    const { stateBytes, logRows, logBytes } = await this.makeRoom(id, change);
    await this.boards.appendChange(id, change);
    if (isLogLong({ stateBytes, logRows: logRows + 1, logBytes: logBytes + change.byteLength })) {
      await this.compactLog(id);
    }
  }

  private async makeRoom(id: string, change: Uint8Array): Promise<BoardSizeType> {
    const size = await this.boards.measure(id);
    if (canFit(size, change)) {
      return size;
    }
    await this.compactor.compact(id, ({ logRows }) => logRows > 0);
    const compactedSize = await this.boards.measure(id);
    if (!canFit(compactedSize, change)) {
      throw BoardErrors.full();
    }
    return compactedSize;
  }

  private async compactLog(id: string): Promise<void> {
    try {
      await this.compactor.compact(id, isLogLong);
    } catch (err) {
      // The change is already saved, so an error here would only make the user send it again.
      this.logger.error({ err, boardId: id }, "board compaction failed");
    }
  }
}
