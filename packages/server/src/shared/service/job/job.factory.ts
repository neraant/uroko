import type { EnvType } from "@workspace/contract/shared/env.schema";
import type { LoggerType } from "#src/shared/log/app.logger";
import { createDevJob, type DevJobType } from "#src/shared/service/job/job.dev.adapter";
import { AdapterNotReadyError } from "#src/shared/service/service.error";

export function createJob(env: EnvType, logger: LoggerType): DevJobType {
  if (env.EXTERNAL_SERVICES === "live") {
    throw new AdapterNotReadyError("job");
  }
  return createDevJob(logger);
}
