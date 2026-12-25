import type { BoardInLessonType, BoardType } from "#src/module/board/domain/board.entity";
import type { BoardSizeType } from "#src/module/board/domain/board-size";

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
  lockState(id: string): Promise<{ state: Uint8Array | null } | null>;
  takeLog(id: string): Promise<Uint8Array[]>;
  saveState(id: string, state: Uint8Array): Promise<void>;
};

export type BoardTransactionType = <T>(
  work: (repos: { boards: BoardCompactionRepositoryType }) => Promise<T>,
) => Promise<T>;

export type StudentLessonType = {
  id: string;
  status: "scheduled" | "completed" | "cancelled";
  studentId: string;
  isStudentActive: boolean;
};

export type LessonPortType = {
  /** Lessons the student cannot open now are left out. */
  findStudentLessons(userId: string, lessonIds: string[]): Promise<StudentLessonType[]>;
};
