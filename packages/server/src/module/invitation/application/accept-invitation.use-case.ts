import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { InvitationTokenInputType } from "@workspace/contract/invitation/invitation.schema";
import { isOwnWorkspace } from "@workspace/contract/shared/scope.permission";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  InvitationLinkType,
  InvitationTransactionType,
} from "#src/module/invitation/application/port/invitation.port";
import { assertInvitationOpen } from "#src/module/invitation/domain/invitation.entity";
import { InvitationErrors } from "#src/module/invitation/domain/invitation.error";

export class AcceptInvitationUseCase {
  constructor(
    private readonly transaction: InvitationTransactionType,
    private readonly link: InvitationLinkType,
  ) {}

  async execute(scope: ScopeType, { token }: InvitationTokenInputType): Promise<void> {
    const { userId, role } = scope.actor;
    if (role !== UserRole.Student || !isOwnWorkspace(scope)) {
      throw InvitationErrors.studentAccountRequired();
    }
    const now = new Date();
    const tokenHash = this.link.hashToken(token);

    await this.transaction(async ({ invitations, students, publish }) => {
      const studentId = (await invitations.findByTokenHash(tokenHash))?.studentId;
      const card = studentId ? await students.findCardForUpdate(studentId) : null;
      // Read again: while we waited for the card, the tutor could cancel the invitation.
      const invitation = card && (await invitations.findByTokenHash(tokenHash));
      if (!invitation) {
        throw InvitationErrors.notFound();
      }
      assertInvitationOpen(invitation, now);

      if ((await students.connect(card, userId)) === "hasAnotherCard") {
        throw InvitationErrors.anotherCard();
      }
      await invitations.markAccepted(invitation.id, now);
      await publish({ type: "student.connected", actorId: userId, studentId: card.id });
    });
  }
}
