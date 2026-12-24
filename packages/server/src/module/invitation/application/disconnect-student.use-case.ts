import type { StudentAccessDtoType, StudentIdInputType } from "@workspace/contract/invitation/invitation.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { InvitationTransactionType } from "#src/module/invitation/application/port/invitation.port";
import { assertOwnCard, type StudentAccessReader } from "#src/module/invitation/application/student-access.reader";

export class DisconnectStudentUseCase {
  constructor(
    private readonly transaction: InvitationTransactionType,
    private readonly access: StudentAccessReader,
  ) {}

  async execute(scope: ScopeType, { id }: StudentIdInputType): Promise<StudentAccessDtoType> {
    const now = new Date();

    return this.transaction(async ({ students, invitations, publish }) => {
      const card = assertOwnCard(scope, await students.findCardForUpdate(id));
      if (!card.userId || card.disconnectedAt) {
        return this.access.read(card, invitations, now);
      }
      await students.disconnect({ id, now });
      await publish({ type: "student.disconnected", actorId: scope.actor.userId, studentId: id });
      return this.access.read({ ...card, disconnectedAt: now }, invitations, now);
    });
  }
}
