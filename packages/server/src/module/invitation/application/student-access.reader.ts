import {
  InvitationState,
  NotInvitedReason,
  type StudentAccessDtoType,
} from "@workspace/contract/invitation/invitation.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  InvitationLinkType,
  InvitationRepositoryType,
  StudentCardType,
  UserPortType,
} from "#src/module/invitation/application/port/invitation.port";
import { isInvitationOpen } from "#src/module/invitation/domain/invitation.entity";
import { InvitationErrors } from "#src/module/invitation/domain/invitation.error";

export function assertOwnCard(scope: ScopeType, card: StudentCardType | null): StudentCardType {
  if (card?.tutorId !== scope.workspace.userId) {
    throw InvitationErrors.studentNotFound();
  }
  return card;
}

export class StudentAccessReader {
  constructor(
    private readonly users: UserPortType,
    private readonly link: InvitationLinkType,
  ) {}

  async read(card: StudentCardType, invitations: InvitationRepositoryType, now: Date): Promise<StudentAccessDtoType> {
    const account = card.userId && !card.disconnectedAt ? await this.users.findUser(card.userId) : null;
    if (account) {
      return { state: InvitationState.Connected, accountEmail: account.email };
    }

    const invitation = await invitations.findLatest(card.id);
    if (invitation && isInvitationOpen(invitation, now)) {
      const { id, email, expiresAt } = invitation;
      return { state: InvitationState.Invited, url: this.link.getUrl(id), email, cardEmail: card.email, expiresAt };
    }

    const isExpired = invitation && !invitation.revokedAt && !invitation.acceptedAt;
    const otherReason = card.disconnectedAt ? NotInvitedReason.Disconnected : NotInvitedReason.Never;
    return {
      state: InvitationState.NotInvited,
      reason: isExpired ? NotInvitedReason.Expired : otherReason,
      cardEmail: card.email,
    };
  }
}
