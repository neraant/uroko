import type { GroupDtoType, GroupIdInputType } from "@workspace/contract/group/group.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GroupRepositoryType, StudentPortType } from "#src/module/group/application/port/group.port";
import { GroupErrors } from "#src/module/group/domain/group.error";

export class GetGroupUseCase {
  constructor(
    private readonly groups: GroupRepositoryType,
    private readonly getStudents: () => StudentPortType,
  ) {}

  async execute({ workspace }: ScopeType, { id }: GroupIdInputType): Promise<GroupDtoType> {
    const group = await this.groups.find({ id, tutorId: workspace.userId });
    if (!group) {
      throw GroupErrors.notFound();
    }

    const members = await this.groups.listMembers(id);
    const studentIds = members.map(({ studentId }) => studentId);
    const students = await this.getStudents().listOfTutor(group.tutorId, studentIds);
    const prices = new Map(members.map(({ studentId, lessonPrice }) => [studentId, lessonPrice]));

    const { name, subject, lessonPrice, currency, createdAt } = group;
    return {
      id,
      name,
      subject,
      lessonPrice,
      currency,
      createdAt,
      members: students
        .map((student) => ({
          studentId: student.id,
          name: student.name,
          currency: student.currency,
          isArchived: student.isArchived,
          personalPrice: prices.get(student.id) ?? null,
        }))
        .sort((first, second) => first.name.localeCompare(second.name)),
    };
  }
}
