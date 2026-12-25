export const HomeworkErrorCode = {
  NotFound: "HOMEWORK_NOT_FOUND",
  HasSubmissions: "HOMEWORK_HAS_SUBMISSIONS",
  NoStudents: "HOMEWORK_NO_STUDENTS",
  StudentUnavailable: "HOMEWORK_STUDENT_UNAVAILABLE",
  LessonUnavailable: "HOMEWORK_LESSON_UNAVAILABLE",
  DueInPast: "HOMEWORK_DUE_IN_PAST",
} as const;
export type HomeworkErrorCodeType = (typeof HomeworkErrorCode)[keyof typeof HomeworkErrorCode];
