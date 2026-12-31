import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";
import { z } from "zod";
import type {
  AccountRepositoryType,
  DeletionLinkType,
} from "#src/module/profile/application/port/account-deletion.port";
import type { NewOutboxJobType, OutboxHandlerType } from "#src/shared/outbox/outbox.port";
import type { EmailPortType } from "#src/shared/service/email/email.port";
import { createAccountDeletionEmail } from "#src/shared/service/email/template/account-deletion.template";

export const DELETION_EMAIL_KIND = "profile.deletionEmail";

const jobSchema = z.object({ requestId: z.uuid() });

export const createDeletionEmailJob = (requestId: string): NewOutboxJobType => ({
  kind: DELETION_EMAIL_KIND,
  data: { requestId },
});

type SendDeletionEmailDepsType = {
  accounts: Pick<AccountRepositoryType, "findRequest">;
  findUser: (userId: string) => Promise<{ email: string } | null>;
  findLocale: (userId: string) => Promise<LocaleType | undefined>;
  link: DeletionLinkType;
  email: Pick<EmailPortType, "send">;
};

export function createDeletionEmailHandler(deps: SendDeletionEmailDepsType): OutboxHandlerType {
  const { accounts, findUser, findLocale, link, email } = deps;

  return {
    run: async (job) => {
      const { requestId } = jobSchema.parse(job.data);
      const request = await accounts.findRequest(requestId);
      if (!request || request.expiresAt <= new Date()) {
        return;
      }
      const user = await findUser(request.userId);
      if (!user) {
        return;
      }
      const locale = (await findLocale(request.userId)) ?? Locale.En;
      const content = createAccountDeletionEmail({ locale, url: link.getUrl(requestId) });
      await email.send({ ...content, idempotencyKey: job.id, to: { email: user.email } });
    },
  };
}
