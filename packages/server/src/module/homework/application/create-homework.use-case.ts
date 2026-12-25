import type { CreateHomeworkInputType, HomeworkIdType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { giveHomework } from "#src/module/homework/application/give-homework";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { createDraft } from "#src/module/homework/domain/homework.entity";

export class CreateHomeworkUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute({ workspace }: ScopeType, input: CreateHomeworkInputType): Promise<HomeworkIdType> {
    return this.transaction(async (unit) => {
      const draft = createDraft(workspace.userId, input);
      await unit.homework.insert(draft);
      await giveHomework(unit, workspace, draft, input);
      return { id: draft.id };
    });
  }
}
