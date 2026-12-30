import type { WorkContentInputType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { findGivenForUpdate } from "#src/module/homework/application/find-given-for-update";
import type { HomeworkUnitType } from "#src/module/homework/application/port/homework.port";
import { isEditable } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";
import { FileTarget } from "#src/shared/file/file.port";

export async function saveWorkDraft(
  unit: HomeworkUnitType,
  scope: ScopeType,
  { id, text, fileIds }: WorkContentInputType,
): ReturnType<typeof findGivenForUpdate> {
  const given = await findGivenForUpdate(unit, scope, id);
  const { homework, work } = given;
  if (!isEditable(work)) {
    throw HomeworkErrors.notEditable();
  }

  await unit.homework.saveDraftText(work.id, text);
  await unit.files.replaceFiles(scope, {
    target: { type: FileTarget.Work, id: work.id },
    spaceOwnerId: homework.tutorId,
    fileIds,
  });
  return given;
}
