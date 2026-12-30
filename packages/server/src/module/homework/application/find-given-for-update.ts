import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GivenHomeworkType, HomeworkUnitType } from "#src/module/homework/application/port/homework.port";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export async function findGivenForUpdate(
  { homework, modules }: HomeworkUnitType,
  { workspace }: ScopeType,
  homeworkId: string,
): Promise<GivenHomeworkType & { studentName: string }> {
  await homework.lock(homeworkId);
  const cards = await modules.students.listOfUser(workspace.userId);
  const given = await homework.findGiven(
    homeworkId,
    cards.map(({ id }) => id),
  );
  const card = cards.find(({ id }) => id === given?.work.studentId);
  if (!given || !card) {
    throw HomeworkErrors.notFound();
  }
  if (card.access !== "active") {
    throw HomeworkErrors.readOnly();
  }
  return { ...given, studentName: card.name };
}
