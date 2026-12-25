import type { StudentAccessDtoType, StudentIdInputType } from "@workspace/contract/invitation/invitation.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  InvitationRepositoryType,
  InvitationTransactionType,
} from "#src/module/invitation/application/port/invitation.port";
import { assertOwnCard, type StudentAccessReader } from "#src/module/invitation/application/student-access.reader";

export class RevokeInvitationUseCase {
  constructor(
    private readonly transaction: InvitationTransactionType,
    private readonly invitations: InvitationRepositoryType,
    private readonly access: StudentAccessReader,
  ) {}

  async execute(scope: ScopeType, { id }: StudentIdInputType): Promise<StudentAccessDtoType> {
    const now = new Date();

    const card = await this.transaction(async ({ students, invitations }) => {
      const ownCard = assertOwnCard(scope, await students.findCardForUpdate(id));
      await invitations.revokeOpen(id, now);
      return ownCard;
    });
    return this.access.read(card, this.invitations, now);
  }
}
