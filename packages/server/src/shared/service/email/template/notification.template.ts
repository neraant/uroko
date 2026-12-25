import type { NotificationContentType } from "@workspace/contract/notification/notification.schema";
import type { LocaleType } from "@workspace/contract/shared/locale.schema";
import { createNotificationText, NOTIFICATION_TEXTS } from "#src/shared/notification/notification.text";
import type { EmailContentType } from "#src/shared/service/email/email.port";
import { createEmailLayout } from "#src/shared/service/email/template/email.layout";

type NotificationEmailType = {
  notification: NotificationContentType;
  locale: LocaleType;
  timeZone: string;
  baseUrl: string;
};

export function createNotificationEmail({
  notification,
  locale,
  timeZone,
  baseUrl,
}: NotificationEmailType): EmailContentType {
  const { title, paragraphs, action } = createNotificationText(notification, { locale, timeZone });

  return createEmailLayout({
    locale,
    subject: title,
    title,
    paragraphs,
    action: { label: action.label, url: new URL(action.path, baseUrl).toString() },
    note: NOTIFICATION_TEXTS[locale].emailNote,
  });
}
