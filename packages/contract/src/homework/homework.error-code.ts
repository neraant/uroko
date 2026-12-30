export const HomeworkErrorCode = {
  NotFound: "HOMEWORK_NOT_FOUND",
  HasSubmissions: "HOMEWORK_HAS_SUBMISSIONS",
  NoStudents: "HOMEWORK_NO_STUDENTS",
  StudentUnavailable: "HOMEWORK_STUDENT_UNAVAILABLE",
  LessonUnavailable: "HOMEWORK_LESSON_UNAVAILABLE",
  NotReviewable: "HOMEWORK_NOT_REVIEWABLE",
  CommentRequired: "HOMEWORK_COMMENT_REQUIRED",
  DueInPast: "HOMEWORK_DUE_IN_PAST",
  ReadOnly: "HOMEWORK_READ_ONLY",
  EmptyWork: "HOMEWORK_EMPTY_WORK",
  NotEditable: "HOMEWORK_NOT_EDITABLE",
  NotWithdrawable: "HOMEWORK_NOT_WITHDRAWABLE",
  SubmittedByStudent: "HOMEWORK_SUBMITTED_BY_STUDENT",
} as const;
export type HomeworkErrorCodeType = (typeof HomeworkErrorCode)[keyof typeof HomeworkErrorCode];
