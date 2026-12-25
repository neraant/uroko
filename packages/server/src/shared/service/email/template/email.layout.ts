import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";
import type { EmailContentType } from "#src/shared/service/email/email.port";

type PlainTextEmailType = {
  locale: LocaleType;
  subject: string;
  title: string;
  paragraphs: string[];
  action: { label: string; url: string };
  note?: string;
};

const TEXTS = {
  [Locale.En]: {
    link: "If the button does not work, copy this address into your browser:",
    footer: "Uroko, everything a tutor needs in one place. Questions? Just reply to this email.",
  },
  [Locale.Ru]: {
    link: "Если кнопка не работает, скопируйте этот адрес в браузер:",
    footer: "Uroko: всё, что нужно репетитору, в одном месте. Есть вопросы? Просто ответьте на это письмо.",
  },
};

const FONT = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const TEXT = `${FONT};margin:0 0 16px;font-size:16px;line-height:24px;color:#15224f`;
const SMALL = `${FONT};margin:0 0 8px;font-size:14px;line-height:20px;color:#4e5d7d`;

export function createEmailLayout(email: PlainTextEmailType): EmailContentType {
  const singleLine = { ...email, subject: toSingleLine(email.subject), title: toSingleLine(email.title) };
  return { subject: singleLine.subject, html: createHtml(singleLine), text: createText(singleLine) };
}

function toSingleLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function createText({ locale, title, paragraphs, action, note }: PlainTextEmailType): string {
  const blocks = [title, ...paragraphs, `${action.label}:\n${action.url}`, note, `--\n${TEXTS[locale].footer}`];
  return `${blocks.filter(Boolean).join("\n\n")}\n`;
}

function createHtml({ locale, subject, title, paragraphs, action, note }: PlainTextEmailType): string {
  const url = escapeHtml(action.url);

  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f0faff">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0faff">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="${FONT};padding:0 8px 16px;font-size:22px;font-weight:800;color:#1d4ce9">Uroko</td></tr>
<tr><td style="padding:32px 24px;background:#ffffff;border:2px solid #c6def4;border-radius:16px">
<h1 style="${FONT};margin:0 0 16px;font-size:24px;line-height:32px;color:#15224f">${escapeHtml(title)}</h1>
${paragraphs.map((paragraph) => `<p style="${TEXT}">${escapeHtml(paragraph).replaceAll("\n", "<br>")}</p>`).join("\n")}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0">
<tr><td style="background:#1d4ce9;border-radius:12px">
<a href="${url}" style="${FONT};display:inline-block;padding:14px 24px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none">${escapeHtml(action.label)}</a>
</td></tr>
</table>
${note ? `<p style="${TEXT}">${escapeHtml(note)}</p>` : ""}
<p style="${SMALL}">${TEXTS[locale].link}</p>
<p style="${SMALL};word-break:break-all"><a href="${url}" style="color:#1d4ce9">${url}</a></p>
</td></tr>
<tr><td style="${SMALL};padding:16px 8px 0">${TEXTS[locale].footer}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
}

const HTML_ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character] ?? character);
}
