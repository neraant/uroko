import type { EnvType } from "@workspace/contract/shared/env.schema";
import { createDevStorage } from "#src/shared/service/storage/storage.dev.adapter";
import type { StoragePortType } from "#src/shared/service/storage/storage.port";
import { createR2Storage } from "#src/shared/service/storage/storage.r2.adapter";

type StorageType = StoragePortType & { handleDevRequest?: (request: Request) => Promise<Response> };

export function createStorage(env: EnvType): StorageType {
  if (env.EXTERNAL_SERVICES === "live") {
    const jurisdiction = env.R2_JURISDICTION ? `.${env.R2_JURISDICTION}` : "";
    return createR2Storage({
      endpoint: `https://${env.R2_ACCOUNT_ID}${jurisdiction}.r2.cloudflarestorage.com`,
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      bucket: env.R2_BUCKET,
    });
  }
  return createDevStorage({
    dataDir: env.DEV_DATA_DIR,
    baseUrl: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
  });
}
