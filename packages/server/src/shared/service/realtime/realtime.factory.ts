import type { EnvType } from "@workspace/contract/shared/env.schema";
import type { LoggerType } from "#src/shared/log/app.logger";
import { createDevRealtime } from "#src/shared/service/realtime/realtime.dev.adapter";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";
import { createRedisRealtime } from "#src/shared/service/realtime/realtime.redis.adapter";

export function createRealtime(env: EnvType, logger: LoggerType): RealtimePortType {
  return env.EXTERNAL_SERVICES === "live" ? createRedisRealtime(env.REDIS_URL, logger) : createDevRealtime(logger);
}
