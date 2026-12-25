import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  HomeworkModulesPortType,
  HomeworkRepositoryType,
} from "#src/module/homework/application/port/homework.port";

export class HomeworkAccessQuery {
  constructor(
    private readonly homework: HomeworkRepositoryType,
    private readonly getStudents: () => HomeworkModulesPortType["students"],
  ) {}

  async canOpen({ workspace }: ScopeType, homeworkId: string): Promise<boolean> {
    const homework = await this.homework.find(homeworkId);
    if (!homework) {
      return false;
    }
    if (homework.tutorId === workspace.userId) {
      return true;
    }
    if (homework.assignedAt === null) {
      return false;
    }

    const cards = await this.getStudents().listOfUser(workspace.userId);
    const works = await this.homework.listWorks([homeworkId]);
    return cards.some((card) => works.some((work) => work.studentId === card.id));
  }
}
