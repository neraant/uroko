import type { CreateHomeworkInputType, HomeworkIdType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { attachHomeworkFiles } from "#src/module/homework/application/attach-homework-files";
import { giveHomework } from "#src/module/homework/application/give-homework";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { createDraft } from "#src/module/homework/domain/homework.entity";

export class CreateHomeworkUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute(scope: ScopeType, input: CreateHomeworkInputType): Promise<HomeworkIdType> {
    return this.transaction(async (unit) => {
      const draft = createDraft(scope.workspace.userId, input);
      await unit.homework.insert(draft);
      await giveHomework(unit, scope.workspace, draft, input);
      await attachHomeworkFiles(unit, scope, draft, input.fileIds);
      return { id: draft.id };
    });
  }
}
