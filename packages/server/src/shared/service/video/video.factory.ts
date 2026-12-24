import type { EnvType } from "@workspace/contract/shared/env.schema";
import type { LoggerType } from "#src/shared/log/app.logger";
import { createDevVideo } from "#src/shared/service/video/video.dev.adapter";
import { createLiveKitVideo } from "#src/shared/service/video/video.livekit.adapter";
import type { VideoPortType } from "#src/shared/service/video/video.port";

export function createVideo(env: EnvType, logger: LoggerType): VideoPortType {
  if (env.EXTERNAL_SERVICES === "live") {
    return createLiveKitVideo({
      url: env.LIVEKIT_URL,
      apiKey: env.LIVEKIT_API_KEY,
      apiSecret: env.LIVEKIT_API_SECRET,
      logger,
    });
  }
  return createDevVideo(logger);
}
