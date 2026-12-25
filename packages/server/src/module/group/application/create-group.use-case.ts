import { randomUUID } from "node:crypto";
import type { CreatedGroupType, CreateGroupInputType } from "@workspace/contract/group/group.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GroupTransactionType } from "#src/module/group/application/port/group.port";
import { assertCanJoin } from "#src/module/group/domain/group.policy";

export class CreateGroupUseCase {
  constructor(private readonly transaction: GroupTransactionType) {}

  async execute(
    { actor, workspace }: ScopeType,
    { members, ...fields }: CreateGroupInputType,
  ): Promise<CreatedGroupType> {
    const tutorId = workspace.userId;
    const studentIds = members.map(({ studentId }) => studentId);
    const id = randomUUID();
    await this.transaction(async ({ groups, students, publish }) => {
      assertCanJoin(fields.currency, members, await students.listOfTutor(tutorId, studentIds));
      await groups.insert({ id, tutorId, ...fields, createdAt: new Date() });
      await groups.insertMembers(id, members);
      await publish({ type: "group.created", actorId: actor.userId, groupId: id });
    });
    return { id };
  }
}
