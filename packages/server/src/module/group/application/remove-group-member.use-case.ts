import type { RemoveGroupMemberInputType } from "@workspace/contract/group/group.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GroupTransactionType } from "#src/module/group/application/port/group.port";
import { GroupErrors } from "#src/module/group/domain/group.error";

export class RemoveGroupMemberUseCase {
  constructor(private readonly transaction: GroupTransactionType) {}

  async execute({ actor, workspace }: ScopeType, input: RemoveGroupMemberInputType): Promise<void> {
    await this.transaction(async ({ groups, publish }) => {
      const group = await groups.findForUpdate({ id: input.id, tutorId: workspace.userId });
      if (!group) {
        throw GroupErrors.notFound();
      }
      if (!(await groups.deleteMember(group.id, input.studentId))) {
        throw GroupErrors.memberNotFound();
      }
      await publish({
        type: "group.memberRemoved",
        actorId: actor.userId,
        groupId: group.id,
        studentId: input.studentId,
      });
    });
  }
}
