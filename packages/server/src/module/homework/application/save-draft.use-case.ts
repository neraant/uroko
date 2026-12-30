import type { WorkContentInputType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { saveWorkDraft } from "#src/module/homework/application/save-work-draft";

export class SaveDraftUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute(scope: ScopeType, input: WorkContentInputType): Promise<void> {
    await this.transaction((unit) => saveWorkDraft(unit, scope, input));
  }
}
