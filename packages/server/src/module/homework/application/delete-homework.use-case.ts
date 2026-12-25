import type { HomeworkIdType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export class DeleteHomeworkUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute({ workspace }: ScopeType, { id }: HomeworkIdType): Promise<void> {
    await this.transaction(async ({ homework }) => {
      if (!(await homework.findOfTutorForUpdate(id, workspace.userId))) {
        throw HomeworkErrors.notFound();
      }
      const works = await homework.listWorks([id]);
      if (works.some(({ submittedAt }) => submittedAt !== null)) {
        throw HomeworkErrors.hasSubmissions();
      }
      await homework.delete(id);
    });
  }
}
