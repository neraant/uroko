import type { EnvType } from "@workspace/contract/shared/env.schema";
import type { LoggerType } from "#src/shared/log/app.logger";
import { createDevRealtime } from "#src/shared/service/realtime/realtime.dev.adapter";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";
import { AdapterNotReadyError } from "#src/shared/service/service.error";

export function createRealtime(env: EnvType, logger: LoggerType): RealtimePortType {
  if (env.EXTERNAL_SERVICES === "live") {
    throw new AdapterNotReadyError("realtime");
  }
  return createDevRealtime(logger);
}
