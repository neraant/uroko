import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import {
  HomeworkView,
  HomeworkWorkStatus,
  type HomeworkViewType,
  type HomeworkWorkStatusType,
  type ReviewVerdictType,
} from "@workspace/contract/homework/homework.schema";

type HomeworkContentType = {
  title: string;
  description: string;
  links: string[];
  dueAt: Date | null;
};

export type HomeworkType = HomeworkContentType & {
  id: string;
  tutorId: string;
  isTemplate: boolean;
  groupId: string | null;
  lessonId: string | null;
  assignedAt: Date | null;
  changedAt: Date | null;
  createdAt: Date;
};

const pickContent = ({ title, description, links, dueAt }: HomeworkContentType): HomeworkContentType => ({
  title,
  description,
  links,
  dueAt,
});

export function createDraft(tutorId: string, content: HomeworkContentType): HomeworkType {
  return {
    ...pickContent(content),
    id: randomUUID(),
    tutorId,
    isTemplate: false,
    groupId: null,
    lessonId: null,
    assignedAt: null,
    changedAt: null,
    createdAt: new Date(),
  };
}

export const createTemplate = (homework: HomeworkType): HomeworkType => ({
  ...createDraft(homework.tutorId, { ...homework, dueAt: null }),
  isTemplate: true,
});

export function changeContent(homework: HomeworkType, newContent: HomeworkContentType, now: Date): HomeworkType {
  const content = pickContent({ ...newContent, dueAt: homework.isTemplate ? null : newContent.dueAt });
  if (isDeepStrictEqual(content, pickContent(homework))) {
    return homework;
  }
  return { ...homework, ...content, changedAt: homework.assignedAt && now };
}

export function getView({ isTemplate, assignedAt }: HomeworkType): HomeworkViewType {
  if (isTemplate) {
    return HomeworkView.Template;
  }
  return assignedAt ? HomeworkView.Assigned : HomeworkView.Draft;
}

export type HomeworkWorkType = {
  id: string;
  homeworkId: string;
  studentId: string;
  status: HomeworkWorkStatusType;
  submittedAt: Date | null;
  createdAt: Date;
  isMarkedByTutor: boolean;
  isReviewStarted: boolean;
};

export type WorkVersionType = {
  id: string;
  workId: string;
  number: number;
  text: string | null;
  submittedBy: string;
  submittedAt: Date;
};

export type WorkReviewType = {
  id: string;
  comment: string;
  grade: string;
  verdict: ReviewVerdictType | null;
  completedAt: Date | null;
};

export type ReviewedVersionType = Omit<WorkVersionType, "submittedBy"> & { review: WorkReviewType | null };

export const isMarkedByTutor = ({ text }: Pick<WorkVersionType, "text">): boolean => text === null;

type WorkOwnerType = { userId: string | null; access: "active" | "archived" | "disconnected" };

export const isEditable = ({ status }: Pick<HomeworkWorkType, "status">): boolean =>
  status === HomeworkWorkStatus.Assigned || status === HomeworkWorkStatus.NeedsChanges;

export const isOverdue = ({ status }: Pick<HomeworkWorkType, "status">, dueAt: Date | null, now: Date): boolean =>
  status === HomeworkWorkStatus.Assigned && dueAt !== null && dueAt < now;

export const canWithdraw = ({ status, isReviewStarted }: HomeworkWorkType): boolean =>
  status === HomeworkWorkStatus.Submitted && !isReviewStarted;

export const isUnderReview = ({ status, isReviewStarted }: HomeworkWorkType): boolean =>
  status === HomeworkWorkStatus.Submitted && isReviewStarted;

export const canUndoMark = (work: HomeworkWorkType): boolean => canWithdraw(work) && work.isMarkedByTutor;

export const canSubmitThemselves = ({ userId, access }: WorkOwnerType): boolean =>
  userId !== null && access === "active";

export const isLate = ({ submittedAt }: Pick<HomeworkWorkType, "submittedAt">, dueAt: Date | null): boolean =>
  submittedAt !== null && dueAt !== null && submittedAt > dueAt;
