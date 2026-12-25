import type { UpdateGroupInputType } from "@workspace/contract/group/group.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GroupTransactionType, StudentPortType } from "#src/module/group/application/port/group.port";
import { GroupErrors } from "#src/module/group/domain/group.error";
import { assertPricesAreKnown } from "#src/module/group/domain/group.policy";

export class UpdateGroupUseCase {
  constructor(
    private readonly transaction: GroupTransactionType,
    private readonly students: StudentPortType,
  ) {}

  async execute({ workspace }: ScopeType, input: UpdateGroupInputType): Promise<void> {
    await this.transaction(async ({ groups }) => {
      const group = await groups.findForUpdate({ id: input.id, tutorId: workspace.userId });
      if (!group) {
        throw GroupErrors.notFound();
      }
      if (input.currency !== group.currency) {
        const members = await groups.listMembers(group.id);
        const studentIds = members.map(({ studentId }) => studentId);
        const students = await this.students.findStudents({ tutorId: group.tutorId, studentIds });
        assertPricesAreKnown(input.currency, members, students);
      }
      await groups.update({ ...group, ...input });
    });
  }
}
