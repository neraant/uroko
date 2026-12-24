import { PostHog } from "posthog-node";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { AnalyticsPortType } from "#src/shared/service/analytics/analytics.port";

type PostHogConfigType = { key: string; host: string; logger: LoggerType };

export function createPostHogAnalytics({ key, host, logger }: PostHogConfigType): AnalyticsPortType {
  const client = new PostHog(key, { host, disableGeoip: true, requestTimeout: 3000, captureMaxRetries: 0 });
  client.on("error", (err: unknown) => logger.error({ err }, "analytics event not delivered"));

  return {
    track: ({ name, distinctId, ...properties }) =>
      client.captureImmediate({
        event: name,
        distinctId,
        properties,
        options: { process_person_profile: false },
      }),
  };
}
