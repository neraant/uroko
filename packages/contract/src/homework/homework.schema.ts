import { z } from "zod";
import { fileDtoSchema } from "#src/file/file.schema";
import { createPageSchema, paginationInputSchema } from "#src/shared/pagination.schema";
import { textSchema } from "#src/shared/text.schema";

export const HOMEWORK_LINKS_MAX = 20;
export const HOMEWORK_FILES_MAX = 20;
export const WORK_TEXT_MAX = 50_000;
export const REVIEW_COMMENT_MAX = 10_000;
export const REVIEW_GRADE_MAX = 100;

export const HomeworkView = { Assigned: "assigned", Draft: "draft", Template: "template" } as const;
export const homeworkViewSchema = z.enum(HomeworkView);
export type HomeworkViewType = z.infer<typeof homeworkViewSchema>;

export const HomeworkWorkStatus = {
  Assigned: "assigned",
  Submitted: "submitted",
  NeedsChanges: "needs_changes",
  Accepted: "accepted",
} as const;
export const homeworkWorkStatusSchema = z.enum(HomeworkWorkStatus);
export type HomeworkWorkStatusType = z.infer<typeof homeworkWorkStatusSchema>;

export const ReviewVerdict = {
  NeedsChanges: HomeworkWorkStatus.NeedsChanges,
  Accepted: HomeworkWorkStatus.Accepted,
} as const;
export const reviewVerdictSchema = z.enum(ReviewVerdict);
export type ReviewVerdictType = z.infer<typeof reviewVerdictSchema>;

const homeworkContentSchema = z.object({
  title: textSchema.min(1).max(200),
  description: textSchema.max(10_000),
  links: z.array(z.url({ protocol: /^https?$/ }).max(2000)).max(HOMEWORK_LINKS_MAX),
  fileIds: z.array(z.uuid()).max(HOMEWORK_FILES_MAX),
  dueAt: z.coerce.date<Date | string>().nullable(),
});

export const createHomeworkInputSchema = homeworkContentSchema.extend({
  groupId: z.uuid().nullable(),
  studentIds: z.array(z.uuid()).max(200),
  lessonId: z.uuid().nullable(),
  isAssigned: z.boolean(),
});
export type CreateHomeworkInputType = z.infer<typeof createHomeworkInputSchema>;

export const updateHomeworkInputSchema = createHomeworkInputSchema.extend({ id: z.uuid() });
export type UpdateHomeworkInputType = z.infer<typeof updateHomeworkInputSchema>;

export const homeworkIdSchema = z.object({ id: z.uuid() });
export type HomeworkIdType = z.infer<typeof homeworkIdSchema>;

export const listHomeworkInputSchema = paginationInputSchema.extend({
  view: homeworkViewSchema,
  studentId: z.uuid().optional(),
  lessonId: z.uuid().optional(),
});
export type ListHomeworkInputType = z.infer<typeof listHomeworkInputSchema>;

const submissionStateSchema = z.object({
  status: homeworkWorkStatusSchema,
  submittedAt: z.date().nullable(),
  isLate: z.boolean(),
});

export const homeworkWorkDtoSchema = submissionStateSchema.extend({
  id: z.uuid(),
  studentId: z.uuid(),
  studentName: z.string(),
  canMarkSubmitted: z.boolean(),
  canUndoMark: z.boolean(),
});
export type HomeworkWorkDtoType = z.infer<typeof homeworkWorkDtoSchema>;

export const homeworkListItemSchema = z.object({
  id: z.uuid(),
  view: homeworkViewSchema,
  title: z.string(),
  dueAt: z.date().nullable(),
  assignedAt: z.date().nullable(),
  createdAt: z.date(),
  group: z.object({ id: z.uuid(), name: z.string() }).nullable(),
  works: z.array(homeworkWorkDtoSchema),
});
export type HomeworkListItemType = z.infer<typeof homeworkListItemSchema>;

export const homeworkPageSchema = createPageSchema(homeworkListItemSchema);
export type HomeworkPageType = z.infer<typeof homeworkPageSchema>;

export const homeworkDtoSchema = homeworkListItemSchema.extend({
  description: z.string(),
  links: z.array(z.string()),
  files: z.array(fileDtoSchema),
  changedAt: z.date().nullable(),
  lesson: z.object({ id: z.uuid(), startsAt: z.date(), topic: z.string().nullable() }).nullable(),
});
export type HomeworkDtoType = z.infer<typeof homeworkDtoSchema>;

export const givenHomeworkListItemSchema = submissionStateSchema.extend({
  id: z.uuid(),
  title: z.string(),
  dueAt: z.date().nullable(),
  assignedAt: z.date(),
  tutorName: z.string(),
});
export type GivenHomeworkListItemType = z.infer<typeof givenHomeworkListItemSchema>;

export const givenHomeworkPageSchema = createPageSchema(givenHomeworkListItemSchema);
export type GivenHomeworkPageType = z.infer<typeof givenHomeworkPageSchema>;

export const unfinishedHomeworkPageSchema = createPageSchema(
  givenHomeworkListItemSchema.extend({ isOverdue: z.boolean() }),
);
export type UnfinishedHomeworkPageType = z.infer<typeof unfinishedHomeworkPageSchema>;

const workContentDtoSchema = z.object({ text: z.string(), files: z.array(fileDtoSchema) });
export type WorkContentDtoType = z.infer<typeof workContentDtoSchema>;

const workReviewDtoSchema = z.object({
  comment: z.string(),
  grade: z.string(),
  files: z.array(fileDtoSchema),
  verdict: reviewVerdictSchema.nullable(),
  completedAt: z.date().nullable(),
});
export type WorkReviewDtoType = z.infer<typeof workReviewDtoSchema>;

const submissionDtoSchema = workContentDtoSchema.extend({ isMarkedByTutor: z.boolean() });

const workVersionDtoSchema = submissionDtoSchema.extend({
  id: z.uuid(),
  number: z.int().positive(),
  submittedAt: z.date(),
  isLate: z.boolean(),
  review: workReviewDtoSchema.nullable(),
});
export type WorkVersionDtoType = z.infer<typeof workVersionDtoSchema>;

export const reviewedWorkDtoSchema = submissionStateSchema.extend({
  id: z.uuid(),
  homework: z.object({ id: z.uuid(), title: z.string(), dueAt: z.date().nullable() }),
  studentName: z.string(),
  versions: z.array(workVersionDtoSchema),
});
export type ReviewedWorkDtoType = z.infer<typeof reviewedWorkDtoSchema>;

const reviewQueueItemSchema = z.object({
  id: z.uuid(),
  homework: z.object({ id: z.uuid(), title: z.string() }),
  studentName: z.string(),
  submittedAt: z.date(),
  isLate: z.boolean(),
  isReviewStarted: z.boolean(),
});
export const reviewQueuePageSchema = createPageSchema(reviewQueueItemSchema);
export type ReviewQueuePageType = z.infer<typeof reviewQueuePageSchema>;

export const givenHomeworkDtoSchema = givenHomeworkListItemSchema.extend({
  description: z.string(),
  links: z.array(z.string()),
  files: z.array(fileDtoSchema),
  changedAt: z.date().nullable(),
  draft: workContentDtoSchema.nullable(),
  submission: submissionDtoSchema.nullable(),
  reviewedVersions: z.array(workVersionDtoSchema),
  canWithdraw: z.boolean(),
});

export const listMyHomeworkInputSchema = paginationInputSchema.extend({
  lessonId: z.uuid().optional(),
});
export type ListMyHomeworkInputType = z.infer<typeof listMyHomeworkInputSchema>;
export type GivenHomeworkDtoType = z.infer<typeof givenHomeworkDtoSchema>;

export const workContentInputSchema = z.object({
  id: z.uuid(),
  text: textSchema.max(WORK_TEXT_MAX),
  fileIds: z.array(z.uuid()).max(HOMEWORK_FILES_MAX),
});
export type WorkContentInputType = z.infer<typeof workContentInputSchema>;

export const homeworkWorkIdSchema = z.object({ id: z.uuid(), workId: z.uuid() });
export type HomeworkWorkIdType = z.infer<typeof homeworkWorkIdSchema>;

export const saveReviewInputSchema = homeworkWorkIdSchema.extend({
  versionId: z.uuid(),
  comment: textSchema.max(REVIEW_COMMENT_MAX),
  grade: textSchema.max(REVIEW_GRADE_MAX),
  fileIds: z.array(z.uuid()).max(HOMEWORK_FILES_MAX),
  verdict: reviewVerdictSchema.nullable(),
});
export type SaveReviewInputType = z.infer<typeof saveReviewInputSchema>;
