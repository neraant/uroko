export const LessonErrorCode = {
  NotFound: "LESSON_NOT_FOUND",
  AudienceNotFound: "LESSON_AUDIENCE_NOT_FOUND",
  StudentArchived: "LESSON_STUDENT_ARCHIVED",
  GroupTooLarge: "LESSON_GROUP_TOO_LARGE",
  GroupEmpty: "LESSON_GROUP_EMPTY",
  NotScheduled: "LESSON_NOT_SCHEDULED",
} as const;
export type LessonErrorCodeType = (typeof LessonErrorCode)[keyof typeof LessonErrorCode];
