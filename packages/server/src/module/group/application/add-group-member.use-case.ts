import type { GroupMemberChangeInputType } from "@workspace/contract/group/group.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GroupTransactionType, StudentPortType } from "#src/module/group/application/port/group.port";
import { GroupErrors } from "#src/module/group/domain/group.error";
import { assertCanJoin } from "#src/module/group/domain/group.policy";

export class AddGroupMemberUseCase {
  constructor(
    private readonly transaction: GroupTransactionType,
    private readonly students: StudentPortType,
  ) {}

  async execute({ actor, workspace }: ScopeType, { id, ...member }: GroupMemberChangeInputType): Promise<void> {
    const { studentId } = member;
    const students = await this.students.findStudents({ tutorId: workspace.userId, studentIds: [studentId] });

    await this.transaction(async ({ groups, publish }) => {
      const group = await groups.findForUpdate({ id, tutorId: workspace.userId });
      if (!group) {
        throw GroupErrors.notFound();
      }
      assertCanJoin(group.currency, [member], students);
      await groups.insertMembers(id, [member]);
      await publish({ type: "group.memberAdded", actorId: actor.userId, groupId: id, studentId });
    });
  }
}
