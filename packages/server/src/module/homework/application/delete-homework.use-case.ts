import type { HomeworkIdInputType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export class DeleteHomeworkUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute({ workspace }: ScopeType, { id }: HomeworkIdInputType): Promise<void> {
    await this.transaction(async ({ homework }) => {
      if (!(await homework.findOfTutorForUpdate(id, workspace.userId))) {
        throw HomeworkErrors.notFound();
      }
      if (await homework.hasSubmissions(id)) {
        throw HomeworkErrors.hasSubmissions();
      }
      await homework.delete(id);
    });
  }
}
