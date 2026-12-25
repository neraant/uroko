import type { HomeworkIdType, UpdateHomeworkInputType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { giveHomework } from "#src/module/homework/application/give-homework";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { changeContent } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export class UpdateHomeworkUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute({ workspace }: ScopeType, { id, ...input }: UpdateHomeworkInputType): Promise<HomeworkIdType> {
    return this.transaction(async (unit) => {
      const current = await unit.homework.findOfTutorForUpdate(id, workspace.userId);
      if (!current) {
        throw HomeworkErrors.notFound();
      }

      const changed = changeContent(current, input, new Date());
      if (changed.isTemplate) {
        await unit.homework.update(changed);
      } else {
        await giveHomework(unit, workspace, changed, input);
      }
      return { id };
    });
  }
}
