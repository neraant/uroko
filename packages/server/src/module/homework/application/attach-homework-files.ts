import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { HomeworkUnitType } from "#src/module/homework/application/port/homework.port";
import type { HomeworkType } from "#src/module/homework/domain/homework.entity";
import { FileTarget } from "#src/shared/file/file.port";

export async function attachHomeworkFiles(
  { files }: HomeworkUnitType,
  scope: ScopeType,
  homework: HomeworkType,
  fileIds: string[],
): Promise<void> {
  await files.replaceFiles(scope, {
    target: { type: FileTarget.Homework, id: homework.id },
    spaceOwnerId: homework.tutorId,
    fileIds,
  });
}
