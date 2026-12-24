import type { HomeworkDtoType, HomeworkIdInputType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toHomeworkDto } from "#src/module/homework/application/mapper/homework.mapper";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { createTemplate } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export class SaveToLibraryUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute({ workspace }: ScopeType, { id }: HomeworkIdInputType): Promise<HomeworkDtoType> {
    return this.transaction(async ({ homework }) => {
      const source = await homework.findOfTutorForUpdate(id, workspace.userId);
      if (!source) {
        throw HomeworkErrors.notFound();
      }

      const template = createTemplate(source);
      await homework.insert(template);
      return toHomeworkDto(template);
    });
  }
}
