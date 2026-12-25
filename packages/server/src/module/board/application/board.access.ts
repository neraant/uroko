import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardRepositoryType } from "#src/module/board/application/port/board.port";
import { BoardErrors } from "#src/module/board/domain/board.error";

export async function requireOwnBoard(
  boards: Pick<BoardRepositoryType, "findTutorId">,
  { workspace }: ScopeType,
  id: string,
): Promise<void> {
  if ((await boards.findTutorId(id)) !== workspace.userId) {
    throw BoardErrors.notFound();
  }
}
