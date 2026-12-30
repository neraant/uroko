import { UserRole } from "@workspace/contract/auth/auth.schema";
import type {
  InvitationLinkType,
  InvitationRepositoryType,
} from "#src/module/invitation/application/port/invitation.port";
import { assertInvitationOpen } from "#src/module/invitation/domain/invitation.entity";
import { InvitationErrors } from "#src/module/invitation/domain/invitation.error";

export class GetInvitedRoleUseCase {
  constructor(
    private readonly invitations: Pick<InvitationRepositoryType, "findByTokenHash">,
    private readonly link: Pick<InvitationLinkType, "readToken" | "hashToken">,
  ) {}

  async execute(path: string): Promise<typeof UserRole.Student | null> {
    const token = this.link.readToken(path);
    if (token === null) {
      return null;
    }
    const invitation = await this.invitations.findByTokenHash(this.link.hashToken(token));
    if (!invitation) {
      throw InvitationErrors.notFound();
    }
    assertInvitationOpen(invitation, new Date());
    return UserRole.Student;
  }
}
