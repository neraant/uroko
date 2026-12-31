import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";
import type { EmailContentType } from "#src/shared/service/email/email.port";
import { createEmailLayout } from "#src/shared/service/email/template/email.layout";

const TEXTS = {
  [Locale.En]: {
    subject: "Confirm that you want to delete your account",
    title: "Delete your account?",
    paragraphs: [
      "You asked to delete your Uroko account. Open the link to see once more what will be lost and confirm.",
      "Deletion cannot be undone. The link works once, for 1 hour.",
    ],
    action: "Go to deletion",
    note: "If it was not you, do not open the link and change your password: someone else may be signed in to your account.",
  },
  [Locale.Ru]: {
    subject: "Подтвердите удаление аккаунта",
    title: "Удалить аккаунт?",
    paragraphs: [
      "Вы попросили удалить ваш аккаунт в Uroko. Откройте ссылку, чтобы ещё раз увидеть, что будет потеряно, и подтвердить удаление.",
      "Удаление нельзя отменить. Ссылка сработает один раз в течение 1 часа.",
    ],
    action: "Перейти к удалению",
    note: "Если это были не вы, не открывайте ссылку и смените пароль: возможно, в ваш аккаунт вошёл кто-то другой.",
  },
};

export function createAccountDeletionEmail({ locale, url }: { locale: LocaleType; url: string }): EmailContentType {
  const { action, ...texts } = TEXTS[locale];
  return createEmailLayout({ locale, ...texts, action: { label: action, url } });
}
