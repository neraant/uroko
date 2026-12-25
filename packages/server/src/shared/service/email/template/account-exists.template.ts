import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";
import type { EmailContentType } from "#src/shared/service/email/email.port";
import { createEmailLayout } from "#src/shared/service/email/template/email.layout";

const TEXTS = {
  [Locale.En]: {
    subject: "You already have an account",
    title: "You already have an account",
    paragraphs: [
      "Someone tried to sign up for Uroko with this address, but it already has an account. If it was you, just sign in.",
      "If you don’t remember the password, choose a new one. The link works once, for 1 hour.",
    ],
    action: "Choose a new password",
    note: "If it was not you, ignore this email. Nothing has changed.",
  },
  [Locale.Ru]: {
    subject: "У вас уже есть аккаунт",
    title: "У вас уже есть аккаунт",
    paragraphs: [
      "Кто-то попробовал зарегистрироваться в Uroko с этим адресом, но аккаунт с ним уже есть. Если это были вы, просто войдите.",
      "Если вы не помните пароль, придумайте новый. Ссылка сработает один раз в течение 1 часа.",
    ],
    action: "Придумать новый пароль",
    note: "Если это были не вы, не обращайте внимания на это письмо. Ничего не изменилось.",
  },
};

export function createAccountExistsEmail({ locale, url }: { locale: LocaleType; url: string }): EmailContentType {
  const { action, ...texts } = TEXTS[locale];
  return createEmailLayout({ locale, ...texts, action: { label: action, url } });
}
