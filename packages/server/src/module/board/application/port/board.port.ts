import type { BoardKindType, BoardListItemType } from "@workspace/contract/board/board.schema";
import type { LessonBoardInputType, UpdateLessonBoardInputType } from "@workspace/contract/board/lesson-board.schema";
import type { LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BoardInLessonType, BoardType, LessonBoardType } from "#src/module/board/domain/board.entity";
import type { BoardSizeType } from "#src/module/board/domain/board-size";
import type { FilePortType } from "#src/shared/file/file.port";
import type { KeysetType } from "#src/shared/pagination/keyset.cursor";

export type NewBoardType = Pick<BoardType, "id" | "tutorId" | "kind" | "name"> & { state?: Uint8Array };

export type ListBoardsQueryType = {
  tutorId: string;
  kind: BoardKindType;
  after: KeysetType | undefined;
  limit: number;
};

export type BoardLibraryRepositoryType = {
  listByTutor(query: ListBoardsQueryType): Promise<BoardListItemType[]>;
  rename(board: Pick<BoardType, "id" | "tutorId" | "name">): Promise<boolean>;
  delete(board: Pick<BoardType, "id" | "tutorId">): Promise<boolean>;
};

export type BoardRepositoryType = {
  insert(board: NewBoardType): Promise<void>;
  findById(id: string): Promise<BoardType | null>;
  listOpenInLessons(id: string): Promise<BoardInLessonType[]>;
  findCanDraw(id: string, studentId: string): Promise<boolean | null>;
  listChanges(id: string): Promise<Uint8Array[]>;
  measure(id: string): Promise<BoardSizeType>;
  appendChange(id: string, change: Uint8Array): Promise<void>;
};

export type DrawingPermissionType = { studentId: string; canDraw: boolean };

export type LessonBoardRepositoryType = {
  listOfLesson(lessonId: string): Promise<LessonBoardType[]>;
  listLessonIds(boardId: string): Promise<string[]>;
  listBoardIds(lessonId: string): Promise<string[]>;
  attach(link: LessonBoardInputType): Promise<void>;
  updateInLesson(input: UpdateLessonBoardInputType): Promise<boolean>;
  detach(link: LessonBoardInputType): Promise<boolean>;
  listPermissions(boardId: string): Promise<Map<string, boolean>>;
  saveDrawingForEveryone(boardId: string, isEnabled: boolean): Promise<void>;
  savePermission(boardId: string, permission: DrawingPermissionType): Promise<void>;
};

type BoardLockType = { lockOfTutor(board: Pick<BoardType, "id" | "tutorId">): Promise<boolean> };

export type BoardCreationTransactionType = <T>(
  work: (repos: {
    boards: Pick<BoardRepositoryType, "insert"> & Pick<LessonBoardRepositoryType, "attach">;
  }) => Promise<T>,
) => Promise<T>;

export type BoardDrawingTransactionType = <T>(
  work: (repos: {
    boards: BoardLockType & Pick<LessonBoardRepositoryType, "saveDrawingForEveryone" | "savePermission">;
  }) => Promise<T>,
) => Promise<T>;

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

export type BoardCopyTransactionType = <T>(
  work: (repos: {
    boards: BoardLockType &
      Pick<BoardRepositoryType, "insert" | "listChanges"> &
      Pick<LessonBoardRepositoryType, "attach">;
    files: Pick<FilePortType, "copyFiles">;
  }) => Promise<T>,
) => Promise<T>;

export type OpenedLessonType = {
  lesson: {
    id: string;
    status: LessonStatusType;
    groupId: string | null;
    participants: { studentId: string }[];
  };
  access: "full" | "readOnly" | "history";
  studentId: string | null;
};

export type LessonPortType = {
  openMany(scope: ScopeType, ids: string[]): Promise<OpenedLessonType[]>;
};

export type StudentPortType = {
  listOfTutor(
    tutorId: string,
    ids: string[],
  ): Promise<{ id: string; userId: string | null; name: string; access: "active" | "archived" | "disconnected" }[]>;
};

export type GroupPortType = {
  find(id: string): Promise<{ members: { studentId: string }[] } | null>;
};
