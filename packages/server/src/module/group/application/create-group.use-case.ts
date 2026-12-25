import { randomUUID } from "node:crypto";
import type { CreateGroupInputType } from "@workspace/contract/group/group.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GroupTransactionType, StudentPortType } from "#src/module/group/application/port/group.port";
import { assertCanJoin } from "#src/module/group/domain/group.policy";

export class CreateGroupUseCase {
  constructor(
    private readonly transaction: GroupTransactionType,
    private readonly students: StudentPortType,
  ) {}

  async execute(
    { actor, workspace }: ScopeType,
    { members, ...fields }: CreateGroupInputType,
  ): Promise<{ id: string }> {
    const tutorId = workspace.userId;
    const studentIds = members.map(({ studentId }) => studentId);
    assertCanJoin(fields.currency, members, await this.students.findStudents({ tutorId, studentIds }));

    const id = randomUUID();
    await this.transaction(async ({ groups, publish }) => {
      await groups.insert({ id, tutorId, ...fields, createdAt: new Date() });
      await groups.insertMembers(id, members);
      await publish({ type: "group.created", actorId: actor.userId, groupId: id });
    });
    return { id };
  }
}
