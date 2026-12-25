import type { HomeworkDtoType, HomeworkIdType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toHomeworkListItems } from "#src/module/homework/application/mapper/homework.mapper";
import type {
  HomeworkModulesPortType,
  HomeworkRepositoryType,
} from "#src/module/homework/application/port/homework.port";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";
import { FileTarget } from "#src/shared/file/file.port";

export class GetHomeworkUseCase {
  constructor(
    private readonly homework: HomeworkRepositoryType,
    private readonly getModules: () => HomeworkModulesPortType,
  ) {}

  async execute({ workspace }: ScopeType, { id }: HomeworkIdType): Promise<HomeworkDtoType> {
    const homework = await this.homework.findOfTutor(id, workspace.userId);
    const modules = this.getModules();
    const [item] = homework
      ? await toHomeworkListItems({ homework: this.homework, modules }, workspace.userId, [homework])
      : [];
    if (!homework || !item) {
      throw HomeworkErrors.notFound();
    }

    const { description, links, changedAt, lessonId } = homework;
    const lesson = lessonId === null ? null : await modules.lessons.find(lessonId);
    const files = (await modules.files.listFiles(FileTarget.Homework, [id])).get(id) ?? [];
    return {
      ...item,
      description,
      links,
      files,
      changedAt,
      lesson: lesson && { id: lesson.id, startsAt: lesson.startsAt, topic: lesson.topic },
    };
  }
}
