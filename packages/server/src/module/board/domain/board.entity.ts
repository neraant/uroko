export type BoardType = {
  id: string;
  tutorId: string;
  workId: string | null;
  name: string;
  isDrawingEnabled: boolean;
};

export type BoardInLessonType = { lessonId: string; isDrawableAfterLesson: boolean };
