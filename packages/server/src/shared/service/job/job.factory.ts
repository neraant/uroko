import type { EnvType } from "@workspace/contract/shared/env.schema";
import type { LoggerType } from "#src/shared/log/app.logger";
import { createDevJob } from "#src/shared/service/job/job.dev.adapter";
import { createInngestJob } from "#src/shared/service/job/job.inngest.adapter";
import type { JobPortType } from "#src/shared/service/job/job.port";

declare global {
  var __devJob: JobPortType | undefined;
}

export function createJob(env: EnvType, logger: LoggerType): JobPortType {
  if (env.EXTERNAL_SERVICES === "live") {
    return createInngestJob({
      eventKey: env.INNGEST_EVENT_KEY,
      signingKey: env.INNGEST_SIGNING_KEY,
      baseUrl: env.BETTER_AUTH_URL,
      logger,
    });
  }
  // Next.js loads several copies of this module and reloads them in development. One set of timers serves them all.
  return (globalThis.__devJob ??= createDevJob(logger));
}
