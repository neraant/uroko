import type { BoardKindType } from "@workspace/contract/board/board.schema";

export type BoardType = {
  id: string;
  tutorId: string;
  workId: string | null;
  kind: BoardKindType;
  name: string;
  isDrawingEnabled: boolean;
};

export type LessonBoardType = {
  id: string;
  name: string;
  isOpenToStudents: boolean;
  isDrawableAfterLesson: boolean;
  isDrawingEnabled: boolean;
};

export type BoardInLessonType = { lessonId: string; isDrawableAfterLesson: boolean };
