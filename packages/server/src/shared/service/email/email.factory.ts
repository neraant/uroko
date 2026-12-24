import type { EnvType } from "@workspace/contract/shared/env.schema";
import { createDevEmail } from "#src/shared/service/email/email.dev.adapter";
import type { EmailPortType } from "#src/shared/service/email/email.port";
import { AdapterNotReadyError } from "#src/shared/service/service.error";

export function createEmail(env: EnvType): EmailPortType {
  if (env.EXTERNAL_SERVICES === "live") {
    throw new AdapterNotReadyError("email");
  }
  return createDevEmail(env.DEV_DATA_DIR);
}
