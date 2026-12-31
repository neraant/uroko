import type { FirstStepsDtoType } from "@workspace/contract/dashboard/dashboard.schema";
import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { DashboardModulesPortType } from "#src/module/dashboard/application/port/dashboard.port";

export class GetFirstStepsUseCase {
  constructor(private readonly getModules: () => DashboardModulesPortType) {}

  async execute({ workspace }: ScopeType): Promise<FirstStepsDtoType> {
    const { students, lessons, invitations } = this.getModules();
    const [cards, lessonStatuses, hasInvited] = await Promise.all([
      students.listOfTutorWithAnyAccess(workspace.userId),
      lessons.listStatuses(workspace.userId),
      invitations.hasInvited(workspace.userId),
    ]);
    const hasStudent = cards.length > 0;
    const hasLesson = lessonStatuses.length > 0;
    const hasInvitation = hasInvited || cards.some(({ userId }) => userId !== null);

    if (lessonStatuses.includes(LessonStatus.Completed) || (hasStudent && hasLesson && hasInvitation)) {
      return null;
    }
    const studentToInvite = cards.find(({ access, userId }) => access === "active" && userId === null);
    return { hasStudent, hasLesson, hasInvitation, studentToInviteId: studentToInvite?.id ?? null };
  }
}
