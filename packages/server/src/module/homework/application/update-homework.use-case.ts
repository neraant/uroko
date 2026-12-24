import type { HomeworkDtoType, UpdateHomeworkInputType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toHomeworkDto } from "#src/module/homework/application/mapper/homework.mapper";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { changeContent } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export class UpdateHomeworkUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute({ workspace }: ScopeType, { id, ...content }: UpdateHomeworkInputType): Promise<HomeworkDtoType> {
    return this.transaction(async ({ homework }) => {
      const current = await homework.findOfTutorForUpdate(id, workspace.userId);
      if (!current) {
        throw HomeworkErrors.notFound();
      }

      const changed = changeContent(current, content, new Date());
      await homework.update(changed);
      return toHomeworkDto(changed);
    });
  }
}
