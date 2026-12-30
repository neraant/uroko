import {
  BOARD_CHANGED_EVENT,
  type BoardChangedDataType,
  type BoardCursorType,
  getBoardChannel,
  MAX_BOARD_CHANGE_BYTES,
} from "@workspace/contract/board/board.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardAccess } from "#src/module/board/application/board.access";
import type { BoardCompactor } from "#src/module/board/application/board.compactor";
import type { BoardRepositoryType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";
import { mergeChanges, requireValidChange } from "#src/module/board/domain/board-document";
import { type BoardSizeType, canFit, canReplace, isLogLong } from "#src/module/board/domain/board-size";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

const MAX_PUBLISHED_BYTES = 64 * 1024;

type SaveBoardChangeInputType = { id: string; change?: Uint8Array; cursor?: BoardCursorType };

export class SaveBoardChangeUseCase {
  constructor(
    private readonly boards: BoardRepositoryType,
    private readonly access: BoardAccess,
    private readonly compactor: BoardCompactor,
    private readonly realtime: Pick<RealtimePortType, "publish">,
    private readonly logger: LoggerType,
  ) {}

  async execute(scope: ScopeType, { id, change, cursor }: SaveBoardChangeInputType): Promise<void> {
    const namedCursor = cursor && { ...cursor, name: scope.actor.name };
    if (!change) {
      await this.access.requireCachedView(scope, id);
      await this.publish(id, { cursor: namedCursor });
      return;
    }

    if (change.byteLength > MAX_BOARD_CHANGE_BYTES) {
      throw BoardErrors.changeTooLarge();
    }
    requireValidChange(change);
    await this.access.requireDraw(scope, id);

    const { stateBytes, logRows, logBytes } = await this.makeRoom(id, change);
    await this.boards.appendChange(id, change);
    await this.publish(id, {
      change: change.byteLength > MAX_PUBLISHED_BYTES ? null : Buffer.from(change).toString("base64"),
      cursor: namedCursor,
    });
    if (isLogLong({ stateBytes, logRows: logRows + 1, logBytes: logBytes + change.byteLength })) {
      await this.tryCompactLog(id);
    }
  }

  private async publish(id: string, data: BoardChangedDataType): Promise<void> {
    await this.realtime.publish(getBoardChannel(id), { type: BOARD_CHANGED_EVENT, data });
  }

  private async makeRoom(id: string, change: Uint8Array): Promise<BoardSizeType> {
    const size = await this.boards.measure(id);
    if (canFit(size, change)) {
      return size;
    }
    await this.compactor.compact(id);
    const compactedSize = await this.boards.measure(id);
    if (canFit(compactedSize, change)) {
      return compactedSize;
    }
    const merged = mergeChanges([...(await this.boards.listChanges(id)), change]);
    if (!canReplace(compactedSize, merged)) {
      throw BoardErrors.full();
    }
    return compactedSize;
  }

  private async tryCompactLog(id: string): Promise<void> {
    try {
      await this.compactor.compactIfLong(id);
    } catch (err) {
      this.logger.error({ err, boardId: id }, "board compaction failed");
    }
  }
}
