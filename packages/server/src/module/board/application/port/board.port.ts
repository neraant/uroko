import type { BoardSizeType } from "#src/module/board/domain/board-size";

export type BoardRepositoryType = {
  findTutorId(id: string): Promise<string | null>;
  listChanges(id: string): Promise<Uint8Array[]>;
  measure(id: string): Promise<BoardSizeType>;
  appendChange(id: string, change: Uint8Array): Promise<void>;
};

export type BoardCompactionRepositoryType = Pick<BoardRepositoryType, "measure"> & {
  lockState(id: string): Promise<{ state: Uint8Array | null } | null>;
  takeLog(id: string): Promise<Uint8Array[]>;
  saveState(id: string, state: Uint8Array): Promise<void>;
};

export type BoardTransactionType = <T>(
  work: (repos: { boards: BoardCompactionRepositoryType }) => Promise<T>,
) => Promise<T>;
