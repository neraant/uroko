import type { EnvType } from "@workspace/contract/shared/env.schema";
import { createDevStorage } from "#src/shared/service/storage/storage.dev.adapter";
import type { StoragePortType } from "#src/shared/service/storage/storage.port";
import { AdapterNotReadyError } from "#src/shared/service/service.error";

export function createStorage(env: EnvType): StoragePortType {
  if (env.EXTERNAL_SERVICES === "live") {
    throw new AdapterNotReadyError("storage");
  }
  return createDevStorage({ dataDir: env.DEV_DATA_DIR, baseUrl: env.BETTER_AUTH_URL });
}
