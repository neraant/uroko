import { HomeworkWorkStatus } from "@workspace/contract/homework/homework.schema";
import type { HomeworkUnitType } from "#src/module/homework/application/port/homework.port";

export async function withdrawVersion({ homework, outbox }: HomeworkUnitType, workId: string): Promise<void> {
  const withdrawn = await homework.findLatestVersion(workId);
  if (withdrawn) {
    await homework.deleteVersion(withdrawn.id);
  }

  const previous = await homework.findLatestVersion(workId);
  await homework.updateWork({
    id: workId,
    status: previous ? HomeworkWorkStatus.NeedsChanges : HomeworkWorkStatus.Assigned,
    submittedAt: previous?.submittedAt ?? null,
  });
  await outbox.rescheduleSweep();
}
