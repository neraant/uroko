import { Locale } from "@workspace/contract/shared/locale.schema";
import type { EmailContentType } from "#src/shared/service/email/email.port";
import { createConfirmEmail } from "#src/shared/service/email/template/confirm-email.template";
import { createInvitationEmail } from "#src/shared/service/email/template/invitation.template";
import { createResetPasswordEmail } from "#src/shared/service/email/template/reset-password.template";

export function createSampleEmails(baseUrl: string): EmailContentType[] {
  const url = new URL("/sign-in?sample=1&token=sample", baseUrl).toString();

  return Object.values(Locale).flatMap((locale) => [
    createConfirmEmail({ locale, url }),
    createResetPasswordEmail({ locale, url }),
    createInvitationEmail({ locale, tutorName: "Grace Hopper", url }),
  ]);
}
