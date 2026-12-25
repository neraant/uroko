import type { GroupMemberChangeInputType } from "@workspace/contract/group/group.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GroupTransactionType } from "#src/module/group/application/port/group.port";
import { GroupErrors } from "#src/module/group/domain/group.error";
import { assertPricesAreKnown } from "#src/module/group/domain/group.policy";

export class SetMemberPriceUseCase {
  constructor(private readonly transaction: GroupTransactionType) {}

  async execute({ workspace }: ScopeType, { id, ...member }: GroupMemberChangeInputType): Promise<void> {
    await this.transaction(async ({ groups, students }) => {
      const group = await groups.findForUpdate({ id, tutorId: workspace.userId });
      if (!group) {
        throw GroupErrors.notFound();
      }
      if (!(await groups.updateMember(id, member))) {
        throw GroupErrors.memberNotFound();
      }
      assertPricesAreKnown(group.currency, [member], await students.listOfTutor(group.tutorId, [member.studentId]));
    });
  }
}
