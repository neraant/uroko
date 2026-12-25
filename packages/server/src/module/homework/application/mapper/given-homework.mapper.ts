import type { GivenHomeworkListItemType } from "@workspace/contract/homework/homework.schema";
import type { GivenHomeworkType } from "#src/module/homework/application/port/homework.port";
import { isLate } from "#src/module/homework/domain/homework.entity";

export function toGivenListItem({ homework, work }: GivenHomeworkType, tutorName: string): GivenHomeworkListItemType {
  const { id, title, dueAt, assignedAt, createdAt } = homework;
  const { status, submittedAt } = work;
  return {
    id,
    title,
    dueAt,
    assignedAt: assignedAt ?? createdAt,
    tutorName,
    status,
    submittedAt,
    isLate: isLate(work, dueAt),
  };
}
