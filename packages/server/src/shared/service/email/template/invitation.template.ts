import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";
import type { EmailContentType } from "#src/shared/service/email/email.port";
import { createEmailLayout } from "#src/shared/service/email/template/email.layout";

type InvitationEmailType = { locale: LocaleType; tutorName: string; url: string };

const TEXTS = {
  [Locale.En]: (tutorName: string) => ({
    subject: `${tutorName} invites you to Uroko`,
    title: "Your tutor is waiting for you in Uroko",
    paragraphs: [
      `${tutorName} invites you to study together in Uroko. Your lessons, homework and payments are all in one place there.`,
      "The link works once, for 7 days.",
    ],
    action: "Accept invitation",
    note: "If you do not know this person, ignore this email. Nothing will happen.",
  }),
  [Locale.Ru]: (tutorName: string) => ({
    subject: `${tutorName} приглашает вас в Uroko`,
    title: "Репетитор ждёт вас в Uroko",
    paragraphs: [
      `${tutorName} приглашает вас заниматься в Uroko. Там в одном месте собраны ваши уроки, домашние задания и оплаты.`,
      "Ссылка сработает один раз в течение 7 дней.",
    ],
    action: "Принять приглашение",
    note: "Если вы не знаете этого человека, не обращайте внимания на это письмо. Ничего не произойдёт.",
  }),
};

export function createInvitationEmail({ locale, tutorName, url }: InvitationEmailType): EmailContentType {
  const { action, ...texts } = TEXTS[locale](toPlainName(tutorName));
  return createEmailLayout({ locale, ...texts, action: { label: action, url } });
}

/** A tutor chooses the name and the recipient, so the name must not look like a message or a link. */
function toPlainName(name: string): string {
  return name
    .replace(/\s+/g, " ")
    .replace(/\.(?=\S)/g, ". ")
    .trim()
    .slice(0, 60);
}
