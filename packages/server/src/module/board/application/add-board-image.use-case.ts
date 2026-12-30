import { type AddBoardImageInputType, MAX_BOARD_IMAGES } from "@workspace/contract/board/board.schema";
import { FileKind, getFileType } from "@workspace/contract/file/file.type";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardAccess } from "#src/module/board/application/board.access";
import type { BoardImageTransactionType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";
import { FileTarget } from "#src/shared/file/file.port";

export class AddBoardImageUseCase {
  constructor(
    private readonly access: BoardAccess,
    private readonly transaction: BoardImageTransactionType,
  ) {}

  async execute(scope: ScopeType, { id, fileId }: AddBoardImageInputType): Promise<void> {
    await this.access.requireDraw(scope, id);
    await this.transaction(async ({ boards, files }) => {
      await boards.lock(id, { skipLocked: false });
      const board = await boards.findById(id);
      if (!board) {
        throw BoardErrors.notFound();
      }

      const listImages = async () => (await files.listFiles(FileTarget.Board, [id])).get(id) ?? [];
      const currentIds = (await listImages()).map((file) => file.id);
      if (currentIds.includes(fileId)) {
        return;
      }
      if (currentIds.length >= MAX_BOARD_IMAGES) {
        throw BoardErrors.tooManyImages();
      }

      await files.replaceFiles(scope, {
        target: { type: FileTarget.Board, id },
        spaceOwnerId: board.tutorId,
        fileIds: [...currentIds, fileId],
      });
      const added = (await listImages()).find((file) => file.id === fileId);
      if (!added || getFileType(added.name)?.kind !== FileKind.Image) {
        throw BoardErrors.imageNotSupported();
      }
    });
  }
}
