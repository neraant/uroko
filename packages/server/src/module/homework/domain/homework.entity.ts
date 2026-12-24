import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { HomeworkView, type HomeworkViewType } from "@workspace/contract/homework/homework.schema";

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
