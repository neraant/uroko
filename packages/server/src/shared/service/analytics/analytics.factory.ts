import type { EnvType } from "@workspace/contract/shared/env.schema";
import { createDevAnalytics } from "#src/shared/service/analytics/analytics.dev.adapter";
import type { AnalyticsPortType } from "#src/shared/service/analytics/analytics.port";
import { AdapterNotReadyError } from "#src/shared/service/service.error";

export function createAnalytics(env: EnvType): AnalyticsPortType {
  if (env.EXTERNAL_SERVICES === "live") {
    throw new AdapterNotReadyError("analytics");
  }
  return createDevAnalytics(env.DEV_DATA_DIR);
}
