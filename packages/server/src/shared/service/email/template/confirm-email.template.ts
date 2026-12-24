import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";
import type { EmailContentType } from "#src/shared/service/email/email.port";
import { createEmailLayout } from "#src/shared/service/email/template/email.layout";

const TEXTS = {
  [Locale.En]: {
    subject: "Confirm your email",
    title: "Confirm your email",
    paragraphs: ["You signed up for Uroko with this address. Confirm it to start using your account."],
    action: "Confirm email",
    note: "If you did not sign up, ignore this email. The account will not start working.",
  },
  [Locale.Ru]: {
    subject: "Подтвердите почту",
    title: "Подтвердите почту",
    paragraphs: [
      "Вы указали этот адрес при регистрации в Uroko. Подтвердите его, чтобы начать пользоваться аккаунтом.",
    ],
    action: "Подтвердить почту",
    note: "Если вы не регистрировались, не обращайте внимания на это письмо. Аккаунт не заработает.",
  },
};

export function createConfirmEmail({ locale, url }: { locale: LocaleType; url: string }): EmailContentType {
  const { action, ...texts } = TEXTS[locale];
  return createEmailLayout({ locale, ...texts, action: { label: action, url } });
}
