import { localeSchema } from "@workspace/contract/shared/locale.schema";
import { z } from "zod";
import type {
  InvitationLinkType,
  InvitationRepositoryType,
  StudentPortType,
  UserPortType,
} from "#src/module/invitation/application/port/invitation.port";
import { isInvitationOpen } from "#src/module/invitation/domain/invitation.entity";
import type { OutboxHandlerType } from "#src/shared/outbox/outbox.port";
import type { EmailPortType } from "#src/shared/service/email/email.port";
import { createInvitationEmail } from "#src/shared/service/email/template/invitation.template";

export const INVITATION_EMAIL_KIND = "invitation.email";

const jobSchema = z.object({ invitationId: z.uuid(), locale: localeSchema });
export type InvitationEmailJobType = z.infer<typeof jobSchema>;

type SendInvitationEmailDepsType = {
  invitations: InvitationRepositoryType;
  students: Pick<StudentPortType, "findCard">;
  users: UserPortType;
  link: InvitationLinkType;
  email: Pick<EmailPortType, "send">;
};

export function createInvitationEmailJob(deps: SendInvitationEmailDepsType): OutboxHandlerType {
  const { invitations, students, users, link, email } = deps;

  return {
    run: async (job) => {
      const { invitationId, locale } = jobSchema.parse(job.data);
      const invitation = await invitations.findById(invitationId);
      if (!invitation?.email || !isInvitationOpen(invitation, new Date())) {
        return;
      }
      const card = await students.findCard(invitation.studentId);
      const tutor = card && (await users.findUser(card.tutorId));
      if (!tutor) {
        return;
      }
      const content = createInvitationEmail({ locale, tutorName: tutor.name, url: link.getUrl(invitationId) });
      await email.send({ ...content, idempotencyKey: job.id, to: { email: invitation.email } });
    },
  };
}
