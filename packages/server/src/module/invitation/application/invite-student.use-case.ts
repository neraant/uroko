import type { InviteStudentInputType, StudentAccessDtoType } from "@workspace/contract/invitation/invitation.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  InvitationLinkType,
  InvitationRepositoryType,
  InvitationTransactionType,
  StudentCardType,
} from "#src/module/invitation/application/port/invitation.port";
import { assertOwnCard, type StudentAccessReader } from "#src/module/invitation/application/student-access.reader";
import { createInvitation, EMAIL_LIMIT } from "#src/module/invitation/domain/invitation.entity";
import { InvitationErrors } from "#src/module/invitation/domain/invitation.error";
import {
  INVITATION_EMAIL_KIND,
  type InvitationEmailJobType,
} from "#src/module/invitation/application/send-invitation-email.job";

export class InviteStudentUseCase {
  constructor(
    private readonly transaction: InvitationTransactionType,
    private readonly link: InvitationLinkType,
    private readonly access: StudentAccessReader,
  ) {}

  async execute(scope: ScopeType, { id, email, locale }: InviteStudentInputType): Promise<StudentAccessDtoType> {
    const now = new Date();

    return this.transaction(async ({ students, invitations, outbox }) => {
      const card = assertOwnCard(scope, await students.findCardForUpdate(id));
      if (card.userId && !card.disconnectedAt) {
        throw InvitationErrors.alreadyConnected();
      }
      if (email) {
        await assertEmailAllowed(invitations, card, now);
      }

      const invitation = createInvitation({ studentId: id, email, hashToken: this.link.hashTokenOf, now });
      await invitations.revokeOpen(id, now);
      await invitations.insert(invitation);
      if (email) {
        const data: InvitationEmailJobType = { invitationId: invitation.id, locale };
        await outbox.add({ kind: INVITATION_EMAIL_KIND, data });
      }
      return this.access.read(card, invitations, now);
    });
  }
}

async function assertEmailAllowed(
  invitations: InvitationRepositoryType,
  { id, tutorId }: StudentCardType,
  now: Date,
): Promise<void> {
  const since = new Date(now.getTime() - EMAIL_LIMIT.periodMs);
  const toStudent = await invitations.countEmailsSince(since, { tutorId, studentId: id });
  const fromTutor = await invitations.countEmailsSince(since, { tutorId });
  if (toStudent >= EMAIL_LIMIT.perStudent || fromTutor >= EMAIL_LIMIT.perTutor) {
    throw InvitationErrors.tooManyEmails();
  }
}
