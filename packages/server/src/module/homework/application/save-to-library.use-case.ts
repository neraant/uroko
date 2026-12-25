import type { HomeworkIdType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { HomeworkRepositoryType } from "#src/module/homework/application/port/homework.port";
import { createTemplate } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export class SaveToLibraryUseCase {
  constructor(private readonly homework: HomeworkRepositoryType) {}

  async execute({ workspace }: ScopeType, { id }: HomeworkIdType): Promise<HomeworkIdType> {
    const source = await this.homework.findOfTutor(id, workspace.userId);
    if (!source) {
      throw HomeworkErrors.notFound();
    }

    const template = createTemplate(source);
    await this.homework.insert(template);
    return { id: template.id };
  }
}
