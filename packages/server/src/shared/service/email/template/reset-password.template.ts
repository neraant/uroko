import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";
import type { EmailContentType } from "#src/shared/service/email/email.port";
import { createEmailLayout } from "#src/shared/service/email/template/email.layout";

const TEXTS = {
  [Locale.En]: {
    subject: "Reset your password",
    title: "Choose a new password",
    paragraphs: [
      "Someone asked to reset the password of your Uroko account. If it was you, choose a new one.",
      "The link works once, for 1 hour.",
    ],
    action: "Reset password",
    note: "If it was not you, ignore this email. Your password stays the same.",
  },
  [Locale.Ru]: {
    subject: "Сброс пароля",
    title: "Придумайте новый пароль",
    paragraphs: [
      "Мы получили запрос на сброс пароля от вашего аккаунта в Uroko. Если это были вы, придумайте новый пароль.",
      "Ссылка сработает один раз в течение 1 часа.",
    ],
    action: "Сбросить пароль",
    note: "Если это были не вы, не обращайте внимания на это письмо. Пароль останется прежним.",
  },
};

export function createResetPasswordEmail({ locale, url }: { locale: LocaleType; url: string }): EmailContentType {
  const { action, ...texts } = TEXTS[locale];
  return createEmailLayout({ locale, ...texts, action: { label: action, url } });
}
