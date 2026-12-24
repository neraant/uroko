export const LessonErrorCode = {
  GroupTooLarge: "LESSON_GROUP_TOO_LARGE",
  GroupEmpty: "LESSON_GROUP_EMPTY",
} as const;
export type LessonErrorCodeType = (typeof LessonErrorCode)[keyof typeof LessonErrorCode];
