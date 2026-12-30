import type { HomeworkWorkIdType, ReviewedWorkDtoType } from "@workspace/contract/homework/homework.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  HomeworkModulesPortType,
  HomeworkRepositoryType,
} from "#src/module/homework/application/port/homework.port";
import { readVersions } from "#src/module/homework/application/read-versions";
import { isLate } from "#src/module/homework/domain/homework.entity";
import { HomeworkErrors } from "#src/module/homework/domain/homework.error";

export class GetWorkUseCase {
  constructor(
    private readonly homework: HomeworkRepositoryType,
    private readonly getModules: () => HomeworkModulesPortType,
  ) {}

  async execute({ workspace }: ScopeType, { id, workId }: HomeworkWorkIdType): Promise<ReviewedWorkDtoType> {
    const given = await this.homework.findGivenByWork(workId);
    if (!given || given.homework.id !== id || given.homework.tutorId !== workspace.userId) {
      throw HomeworkErrors.notFound();
    }

    const { homework, work } = given;
    const { students, files } = this.getModules();
    const [student] = await students.listOfTutor(workspace.userId, [work.studentId]);
    return {
      id: workId,
      homework: { id, title: homework.title, dueAt: homework.dueAt },
      studentName: student?.name ?? "",
      status: work.status,
      submittedAt: work.submittedAt,
      isLate: isLate(work, homework.dueAt),
      versions: await readVersions(this.homework, files, given),
    };
  }
}
