import { randomUUID } from "node:crypto";
import { HomeworkWorkStatus } from "@workspace/contract/homework/homework.schema";
import type { HomeworkUnitType } from "#src/module/homework/application/port/homework.port";
import type { WorkVersionType } from "#src/module/homework/domain/homework.entity";

export async function submitVersion(
  { homework }: HomeworkUnitType,
  content: Pick<WorkVersionType, "workId" | "text" | "submittedBy">,
): Promise<WorkVersionType> {
  const previous = await homework.findLatestVersion(content.workId);
  const version = { ...content, id: randomUUID(), number: (previous?.number ?? 0) + 1, submittedAt: new Date() };
  await homework.insertVersion(version);
  await homework.updateWork({
    id: content.workId,
    status: HomeworkWorkStatus.Submitted,
    submittedAt: version.submittedAt,
  });
  return version;
}
