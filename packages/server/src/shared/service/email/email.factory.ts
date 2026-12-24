import type { EnvType } from "@workspace/contract/shared/env.schema";
import { createBrevoEmail } from "#src/shared/service/email/email.brevo.adapter";
import { createDevEmail, type DevEmailType } from "#src/shared/service/email/email.dev.adapter";
import type { EmailPortType } from "#src/shared/service/email/email.port";

type EmailServiceType = DevEmailType | (EmailPortType & { mailbox: null });

export function createEmail(env: EnvType): EmailServiceType {
  if (env.EXTERNAL_SERVICES === "dev") {
    return createDevEmail({ dataDir: env.DEV_DATA_DIR, baseUrl: env.BETTER_AUTH_URL });
  }
  const brevo = createBrevoEmail({ apiKey: env.BREVO_API_KEY, from: env.EMAIL_FROM, replyTo: env.SUPPORT_EMAIL });
  return { ...brevo, mailbox: null };
}
