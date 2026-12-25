import type { GivenHomeworkDtoType, HomeworkIdType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toGivenListItem } from "#src/module/homework/application/mapper/given-homework.mapper";
import type {
  HomeworkModulesPortType,
  HomeworkRepositoryType,
} from "#src/module/homework/application/port/homework.port";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";
import { FileTarget } from "#src/shared/file/file.port";

export class GetMyHomeworkUseCase {
  constructor(
    private readonly homework: HomeworkRepositoryType,
    private readonly getModules: () => HomeworkModulesPortType,
  ) {}

  async execute({ workspace }: ScopeType, { id }: HomeworkIdType): Promise<GivenHomeworkDtoType> {
    const { students, tutors, files } = this.getModules();
    const cards = await students.listOfUser(workspace.userId);
    const given = await this.homework.findGiven(
      id,
      cards.map((card) => card.id),
    );
    if (!given) {
      throw HomeworkErrors.notFound();
    }

    const { homework, work } = given;
    const { description, links, changedAt, tutorId } = homework;
    const tutor = await tutors.findWorkspace(tutorId);
    return {
      ...toGivenListItem(given, tutor?.name ?? ""),
      description,
      links,
      files: (await files.listFiles(FileTarget.Homework, [id])).get(id) ?? [],
      changedAt: changedAt && changedAt > work.createdAt ? changedAt : null,
    };
  }
}
