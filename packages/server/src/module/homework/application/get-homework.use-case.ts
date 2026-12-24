import type { HomeworkDtoType, HomeworkIdInputType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toHomeworkDto } from "#src/module/homework/application/mapper/homework.mapper";
import type { HomeworkRepositoryType } from "#src/module/homework/application/port/homework.port";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export class GetHomeworkUseCase {
  constructor(private readonly homework: HomeworkRepositoryType) {}

  async execute({ workspace }: ScopeType, { id }: HomeworkIdInputType): Promise<HomeworkDtoType> {
    const homework = await this.homework.findOfTutor(id, workspace.userId);
    if (!homework) {
      throw HomeworkErrors.notFound();
    }
    return toHomeworkDto(homework);
  }
}
