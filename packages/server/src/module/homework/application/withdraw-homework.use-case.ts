import type { HomeworkIdType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { findGivenForUpdate } from "#src/module/homework/application/find-given-for-update";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { withdrawVersion } from "#src/module/homework/application/withdraw-version";
import { canWithdraw } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export class WithdrawHomeworkUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute(scope: ScopeType, { id }: HomeworkIdType): Promise<void> {
    await this.transaction(async (unit) => {
      const { work } = await findGivenForUpdate(unit, scope, id);
      if (!canWithdraw(work)) {
        throw HomeworkErrors.notWithdrawable();
      }
      await withdrawVersion(unit, work.id);
    });
  }
}
