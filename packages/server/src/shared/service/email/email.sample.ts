import { Locale } from "@workspace/contract/shared/locale.schema";
import { createSampleNotifications } from "#src/shared/notification/notification.sample";
import type { EmailContentType } from "#src/shared/service/email/email.port";
import { createAccountExistsEmail } from "#src/shared/service/email/template/account-exists.template";
import { createAccountDeletionEmail } from "#src/shared/service/email/template/account-deletion.template";
import { createConfirmEmail } from "#src/shared/service/email/template/confirm-email.template";
import { createInvitationEmail } from "#src/shared/service/email/template/invitation.template";
import { createNotificationEmail } from "#src/shared/service/email/template/notification.template";
import { createResetPasswordEmail } from "#src/shared/service/email/template/reset-password.template";

const TIME_ZONES = { [Locale.En]: "Europe/London", [Locale.Ru]: "Europe/Moscow" };

export function createSampleEmails(baseUrl: string): EmailContentType[] {
  const url = new URL("/sign-in?sample=1&token=sample", baseUrl).toString();

  return Object.values(Locale).flatMap((locale) => [
    createConfirmEmail({ locale, url }),
    createResetPasswordEmail({ locale, url }),
    createAccountExistsEmail({ locale, url }),
    createAccountDeletionEmail({ locale, url }),
    createInvitationEmail({ locale, tutorName: "Grace Hopper", url }),
    ...createSampleNotifications(locale).map((notification) =>
      createNotificationEmail({ notification, locale, timeZone: TIME_ZONES[locale], baseUrl }),
    ),
  ]);
}
