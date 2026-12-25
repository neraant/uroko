import type { HomeworkIdType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { HomeworkTransactionType } from "#src/module/homework/application/port/homework.port";
import { createTemplate } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";
import { FileTarget } from "#src/shared/file/file.port";

export class SaveToLibraryUseCase {
  constructor(private readonly transaction: HomeworkTransactionType) {}

  async execute({ workspace }: ScopeType, { id }: HomeworkIdType): Promise<HomeworkIdType> {
    return this.transaction(async ({ homework, files }) => {
      const source = await homework.findOfTutor(id, workspace.userId);
      if (!source) {
        throw HomeworkErrors.notFound();
      }

      const template = createTemplate(source);
      await homework.insert(template);
      await files.copyFiles(
        { type: FileTarget.Homework, id: source.id },
        { type: FileTarget.Homework, id: template.id },
      );
      return { id: template.id };
    });
  }
}
