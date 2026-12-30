import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  GivenHomeworkType,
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

  async canOpenDraft(scope: ScopeType, workId: string): Promise<boolean> {
    return this.isAuthor(scope, await this.homework.findGivenByWork(workId));
  }

  async canOpenVersion(scope: ScopeType, versionId: string): Promise<boolean> {
    const given = await this.homework.findGivenByVersion(versionId);
    return given?.homework.tutorId === scope.workspace.userId || this.isAuthor(scope, given);
  }

  async canOpenReview(scope: ScopeType, reviewId: string): Promise<boolean> {
    const reviewed = await this.homework.findGivenByReview(reviewId);
    if (reviewed?.homework.tutorId === scope.workspace.userId) {
      return true;
    }
    return reviewed?.isCompleted === true && this.isAuthor(scope, reviewed);
  }

  private async isAuthor({ workspace }: ScopeType, given: GivenHomeworkType | null): Promise<boolean> {
    const cards = given ? await this.getStudents().listOfUser(workspace.userId) : [];
    return cards.some(({ id }) => id === given?.work.studentId);
  }
}
