import type { HomeworkWorkIdType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { findWorkOfTutor } from "#src/module/homework/application/find-work-of-tutor";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { withdrawVersion } from "#src/module/homework/application/withdraw-version";
import { canUndoMark } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export class UndoMarkUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute(scope: ScopeType, input: HomeworkWorkIdType): Promise<void> {
    await this.transaction(async (unit) => {
      const work = await findWorkOfTutor(unit, scope, input);
      if (!canUndoMark(work)) {
        throw HomeworkErrors.notWithdrawable();
      }
      await withdrawVersion(unit, work.id);
    });
  }
}
