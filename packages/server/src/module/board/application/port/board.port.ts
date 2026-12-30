import type { LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardInLessonType, BoardType } from "#src/module/board/domain/board.entity";
import type { BoardSizeType } from "#src/module/board/domain/board-size";
import type { FilePortType } from "#src/shared/file/file.port";

export type BoardRepositoryType = {
  insert(board: Pick<BoardType, "id" | "tutorId" | "name">): Promise<void>;
  findById(id: string): Promise<BoardType | null>;
  listOpenInLessons(id: string): Promise<BoardInLessonType[]>;
  findCanDraw(id: string, studentId: string): Promise<boolean | null>;
  listChanges(id: string): Promise<Uint8Array[]>;
  measure(id: string): Promise<BoardSizeType>;
  appendChange(id: string, change: Uint8Array): Promise<void>;
};

export type BoardCompactionRepositoryType = Pick<BoardRepositoryType, "measure"> & {
  lock(id: string, options: { skipLocked: boolean }): Promise<boolean>;
  findState(id: string): Promise<Uint8Array | null>;
  takeLog(id: string): Promise<Uint8Array[]>;
  saveState(id: string, state: Uint8Array): Promise<void>;
};

export type BoardTransactionType = <T>(
  work: (repos: { boards: BoardCompactionRepositoryType }) => Promise<T>,
) => Promise<T>;

export type BoardImageTransactionType = <T>(
  work: (repos: {
    boards: Pick<BoardRepositoryType, "findById"> & Pick<BoardCompactionRepositoryType, "lock">;
    files: Pick<FilePortType, "listFiles" | "replaceFiles">;
  }) => Promise<T>,
) => Promise<T>;

export type OpenedLessonType = {
  lesson: { id: string; status: LessonStatusType };
  access: "full" | "readOnly" | "history";
  studentId: string | null;
};

export type LessonPortType = {
  openMany(scope: ScopeType, ids: string[]): Promise<OpenedLessonType[]>;
};
