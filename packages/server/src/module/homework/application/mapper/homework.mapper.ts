import type { HomeworkDtoType } from "@workspace/contract/homework/homework.schema";
import { getView, type HomeworkType } from "#src/module/homework/domain/homework.entity";

export function toHomeworkDto(homework: HomeworkType): HomeworkDtoType {
  const { id, title, description, links, dueAt, assignedAt, changedAt, createdAt } = homework;
  return { id, view: getView(homework), title, description, links, dueAt, assignedAt, changedAt, createdAt };
}
