import type { GroupMemberChangeInputType } from "@workspace/contract/group/group.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GroupTransactionType } from "#src/module/group/application/port/group.port";
import { GroupErrors } from "#src/module/group/domain/group.error";
import { assertCanJoin } from "#src/module/group/domain/group.policy";

export class AddGroupMemberUseCase {
  constructor(private readonly transaction: GroupTransactionType) {}

  async execute({ actor, workspace }: ScopeType, { id, ...member }: GroupMemberChangeInputType): Promise<void> {
    const { studentId } = member;
    await this.transaction(async ({ groups, students, publish }) => {
      const group = await groups.findForUpdate({ id, tutorId: workspace.userId });
      if (!group) {
        throw GroupErrors.notFound();
      }
      assertCanJoin(group.currency, [member], await students.listOfTutor(group.tutorId, [studentId]));
      await groups.insertMembers(id, [member]);
      await publish({ type: "group.memberAdded", actorId: actor.userId, groupId: id, studentId });
    });
  }
}
