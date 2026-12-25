import type {
  InvitationPreviewDtoType,
  InvitationTokenInputType,
} from "@workspace/contract/invitation/invitation.schema";
import type {
  InvitationLinkType,
  InvitationRepositoryType,
  StudentPortType,
  UserPortType,
} from "#src/module/invitation/application/port/invitation.port";
import { assertInvitationOpen } from "#src/module/invitation/domain/invitation.entity";
import { InvitationErrors } from "#src/module/invitation/domain/invitation.error";

type PreviewInvitationDepsType = {
  invitations: InvitationRepositoryType;
  students: Pick<StudentPortType, "findCard">;
  users: UserPortType;
  link: InvitationLinkType;
};

export class PreviewInvitationUseCase {
  constructor(private readonly deps: PreviewInvitationDepsType) {}

  async execute({ token }: InvitationTokenInputType): Promise<InvitationPreviewDtoType> {
    const { invitations, students, users, link } = this.deps;
    const invitation = await invitations.findByTokenHash(link.hashToken(token));
    if (!invitation) {
      throw InvitationErrors.notFound();
    }
    assertInvitationOpen(invitation, new Date());

    const card = await students.findCard(invitation.studentId);
    const tutor = card && (await users.findUser(card.tutorId));
    if (!tutor) {
      throw InvitationErrors.notFound();
    }
    return { tutorName: tutor.name, email: invitation.email };
  }
}
