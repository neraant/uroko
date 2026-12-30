import type { HomeworkWorkIdType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { HomeworkUnitType } from "#src/module/homework/application/port/homework.port";
import type { HomeworkWorkType } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export async function findWorkOfTutor(
  { homework }: HomeworkUnitType,
  { workspace }: ScopeType,
  { id, workId }: HomeworkWorkIdType,
): Promise<HomeworkWorkType> {
  const found = await homework.findOfTutorForUpdate(id, workspace.userId);
  const works = found?.assignedAt ? await homework.listWorks([id]) : [];
  const work = works.find((candidate) => candidate.id === workId);
  if (!work) {
    throw HomeworkErrors.notFound();
  }
  return work;
}
