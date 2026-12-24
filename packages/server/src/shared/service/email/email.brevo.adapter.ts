import { z } from "zod";
import { EmailNotSentError, type EmailPortType } from "#src/shared/service/email/email.port";

const API_URL = "https://api.brevo.com/v3/smtp/email";
const TIMEOUT_MS = 15_000;
const MAX_NAME_LENGTH = 70;
const SENDER_NAME = "Uroko";
const DUPLICATE_CODES = ["duplicate_parameter", "duplicate_request"];

const errorSchema = z.object({ code: z.string() });

type BrevoConfigType = { apiKey: string; from: string; replyTo: string };

export function createBrevoEmail({ apiKey, from, replyTo }: BrevoConfigType): EmailPortType {
  return {
    send: async ({ idempotencyKey, to, subject, html, text }) => {
      const name = to.name && cutName(to.name);
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          sender: { email: from, name: SENDER_NAME },
          replyTo: { email: replyTo },
          to: [{ email: to.email, ...(name && { name }) }],
          subject: breakPlaceholders(subject, "{ "),
          htmlContent: breakPlaceholders(html, "&#123;"),
          textContent: breakPlaceholders(text, "{ "),
          headers: { idempotencyKey },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) {
        return;
      }

      const code = await readErrorCode(response);
      if (!DUPLICATE_CODES.includes(code)) {
        throw new EmailNotSentError(response.status, code);
      }
    },
  };
}

function cutName(name: string): string {
  const halfOfEmoji = /[\uD800-\uDBFF]$/;
  return name.trim().slice(0, MAX_NAME_LENGTH).replace(halfOfEmoji, "");
}

// Brevo fills in {{ placeholders }} and runs {% tags %}, also in what a user typed.
function breakPlaceholders(content: string, brace: string): string {
  return content.replace(/\{(?=[{%#])/g, brace);
}

async function readErrorCode(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  return errorSchema.safeParse(body).data?.code ?? "unknown";
}
