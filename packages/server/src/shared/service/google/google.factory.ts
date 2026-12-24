import type { EnvType } from "@workspace/contract/shared/env.schema";
import { createDevGoogle, type DevGoogleToolsType } from "#src/shared/service/google/google.dev.adapter";
import { createLiveGoogle } from "#src/shared/service/google/google.live.adapter";
import type { GooglePortType } from "#src/shared/service/google/google.port";

export function createGoogle(env: EnvType): GooglePortType & { dev: DevGoogleToolsType | null } {
  if (env.EXTERNAL_SERVICES === "live") {
    const google = createLiveGoogle({ clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET });
    return { ...google, dev: null };
  }
  return createDevGoogle({ dataDir: env.DEV_DATA_DIR, baseUrl: env.BETTER_AUTH_URL });
}
