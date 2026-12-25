import type { HomeworkIdType, UpdateHomeworkInputType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { attachHomeworkFiles } from "#src/module/homework/application/attach-homework-files";
import { giveHomework } from "#src/module/homework/application/give-homework";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { changeContent } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";
import { FileTarget } from "#src/shared/file/file.port";

export class UpdateHomeworkUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute(scope: ScopeType, { id, ...input }: UpdateHomeworkInputType): Promise<HomeworkIdType> {
    return this.transaction(async (unit) => {
      const current = await unit.homework.findOfTutorForUpdate(id, scope.workspace.userId);
      if (!current) {
        throw HomeworkErrors.notFound();
      }

      const changed = changeContent(current, input, new Date());
      const previousIds = ((await unit.files.listFiles(FileTarget.Homework, [id])).get(id) ?? []).map(
        ({ id: fileId }) => fileId,
      );
      const filesChanged = previousIds.join() !== input.fileIds.join();
      const saved =
        changed.assignedAt && filesChanged ? { ...changed, changedAt: changed.changedAt ?? new Date() } : changed;
      if (saved.isTemplate) {
        await unit.homework.update(saved);
      } else {
        await giveHomework(unit, scope.workspace, saved, input);
      }
      await attachHomeworkFiles(unit, scope, saved, input.fileIds);
      return { id };
    });
  }
}
