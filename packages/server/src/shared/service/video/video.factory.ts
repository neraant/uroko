import type { EnvType } from "@workspace/contract/shared/env.schema";
import { AdapterNotReadyError } from "#src/shared/service/service.error";
import { createLiveKitVideo } from "#src/shared/service/video/video.livekit.adapter";
import type { VideoPortType } from "#src/shared/service/video/video.port";

// `livekit-server --dev` always uses these keys.
const LOCAL_LIVEKIT = { url: "ws://localhost:7880", apiKey: "devkey", apiSecret: "secret" };

export function createVideo(env: EnvType): VideoPortType {
  if (env.EXTERNAL_SERVICES === "live") {
    throw new AdapterNotReadyError("video");
  }
  return createLiveKitVideo(LOCAL_LIVEKIT);
}
