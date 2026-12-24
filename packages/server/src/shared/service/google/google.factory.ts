import type { EnvType } from "@workspace/contract/shared/env.schema";
import { createDevGoogle } from "#src/shared/service/google/google.dev.adapter";
import type { GooglePortType } from "#src/shared/service/google/google.port";
import { AdapterNotReadyError } from "#src/shared/service/service.error";

export function createGoogle(env: EnvType): GooglePortType {
  if (env.EXTERNAL_SERVICES === "live") {
    throw new AdapterNotReadyError("google");
  }
  return createDevGoogle({ dataDir: env.DEV_DATA_DIR, baseUrl: env.BETTER_AUTH_URL });
}
