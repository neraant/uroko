import type { GroupMemberChangeInputType } from "@workspace/contract/group/group.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GroupTransactionType, StudentPortType } from "#src/module/group/application/port/group.port";
import { GroupErrors } from "#src/module/group/domain/group.error";
import { assertPricesAreKnown } from "#src/module/group/domain/group.policy";

export class SetMemberPriceUseCase {
  constructor(
    private readonly transaction: GroupTransactionType,
    private readonly students: StudentPortType,
  ) {}

  async execute({ workspace }: ScopeType, { id, ...member }: GroupMemberChangeInputType): Promise<void> {
    const studentIds = [member.studentId];
    const students = await this.students.findStudents({ tutorId: workspace.userId, studentIds });

    await this.transaction(async ({ groups }) => {
      const group = await groups.findForUpdate({ id, tutorId: workspace.userId });
      if (!group) {
        throw GroupErrors.notFound();
      }
      if (!(await groups.updateMember(id, member))) {
        throw GroupErrors.memberNotFound();
      }
      assertPricesAreKnown(group.currency, [member], students);
    });
  }
}
