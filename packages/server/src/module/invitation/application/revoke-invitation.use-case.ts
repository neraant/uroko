import type { StudentAccessDtoType, StudentIdInputType } from "@workspace/contract/invitation/invitation.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { InvitationTransactionType } from "#src/module/invitation/application/port/invitation.port";
import { assertOwnCard, type StudentAccessReader } from "#src/module/invitation/application/student-access.reader";

export class RevokeInvitationUseCase {
  constructor(
    private readonly transaction: InvitationTransactionType,
    private readonly access: StudentAccessReader,
  ) {}

  async execute(scope: ScopeType, { id }: StudentIdInputType): Promise<StudentAccessDtoType> {
    const now = new Date();

    return this.transaction(async ({ students, invitations }) => {
      const card = assertOwnCard(scope, await students.findCardForUpdate(id));
      await invitations.revokeOpen(id, now);
      return this.access.read(card, invitations, now);
    });
  }
}
