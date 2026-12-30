import type { HomeworkWorkIdType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { findWorkOfTutor } from "#src/module/homework/application/find-work-of-tutor";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { submitVersion } from "#src/module/homework/application/submit-version";
import { canSubmitThemselves, isEditable } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export class MarkSubmittedUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute(scope: ScopeType, input: HomeworkWorkIdType): Promise<void> {
    await this.transaction(async (unit) => {
      const work = await findWorkOfTutor(unit, scope, input);
      const students = await unit.modules.students.listOfTutor(scope.workspace.userId, [work.studentId]);
      if (students.some(canSubmitThemselves)) {
        throw HomeworkErrors.submittedByStudent();
      }
      if (!isEditable(work)) {
        throw HomeworkErrors.notEditable();
      }
      await submitVersion(unit, { workId: work.id, text: null, submittedBy: scope.actor.userId });
    });
  }
}
