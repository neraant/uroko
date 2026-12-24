import type { CreateHomeworkInputType, HomeworkDtoType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toHomeworkDto } from "#src/module/homework/application/mapper/homework.mapper";
import type { HomeworkRepositoryType } from "#src/module/homework/application/port/homework.port";
import { createDraft } from "#src/module/homework/domain/homework.entity";

export class CreateHomeworkUseCase {
  constructor(private readonly homework: HomeworkRepositoryType) {}

  async execute({ workspace }: ScopeType, input: CreateHomeworkInputType): Promise<HomeworkDtoType> {
    const draft = createDraft(workspace.userId, input);
    await this.homework.insert(draft);
    return toHomeworkDto(draft);
  }
}
