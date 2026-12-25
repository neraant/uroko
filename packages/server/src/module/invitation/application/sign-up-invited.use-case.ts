import type { SignUpInvitedInputType } from "@workspace/contract/invitation/invitation.schema";
import type {
  InvitationLinkType,
  InvitationRepositoryType,
  StudentSignUpPortType,
} from "#src/module/invitation/application/port/invitation.port";
import { assertInvitationOpen } from "#src/module/invitation/domain/invitation.entity";
import { InvitationErrors } from "#src/module/invitation/domain/invitation.error";

export class SignUpInvitedUseCase {
  constructor(
    private readonly invitations: InvitationRepositoryType,
    private readonly accounts: StudentSignUpPortType,
    private readonly link: InvitationLinkType,
  ) {}

  async execute({ token, ...account }: SignUpInvitedInputType, headers: Headers): Promise<void> {
    const invitation = await this.invitations.findByTokenHash(this.link.hashToken(token));
    if (!invitation) {
      throw InvitationErrors.notFound();
    }
    assertInvitationOpen(invitation, new Date());

    const returnPath = this.link.getPath(token);
    const { isAllowed } = await this.accounts.signUpStudent({ ...account, returnPath }, invitation.id, headers);
    if (!isAllowed) {
      throw InvitationErrors.tooManySignUps();
    }
  }
}
