import type { EnvType } from "@workspace/contract/shared/env.schema";
import type { LoggerType } from "#src/shared/log/app.logger";
import { createDevAnalytics } from "#src/shared/service/analytics/analytics.dev.adapter";
import { type AnalyticsPortType, analyticsEventSchema } from "#src/shared/service/analytics/analytics.port";
import { createPostHogAnalytics } from "#src/shared/service/analytics/analytics.posthog.adapter";

export function createAnalytics(env: EnvType, logger: LoggerType): AnalyticsPortType {
  const adapter =
    env.EXTERNAL_SERVICES === "live"
      ? createPostHogAnalytics({ key: env.POSTHOG_KEY, host: env.POSTHOG_HOST, logger })
      : createDevAnalytics(env.DEV_DATA_DIR);

  return {
    track: async (event) => {
      try {
        await adapter.track(analyticsEventSchema.parse(event));
      } catch (err) {
        logger.error({ err }, "analytics event not recorded");
      }
    },
  };
}
