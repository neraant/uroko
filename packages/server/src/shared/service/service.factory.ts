import type { EnvType } from "@workspace/contract/shared/env.schema";
import type { LoggerType } from "#src/shared/log/app.logger";
import { createAnalytics } from "#src/shared/service/analytics/analytics.factory";
import { createEmail } from "#src/shared/service/email/email.factory";
import { createGoogle } from "#src/shared/service/google/google.factory";
import { createJob } from "#src/shared/service/job/job.factory";
import { createRealtime } from "#src/shared/service/realtime/realtime.factory";
import { createStorage } from "#src/shared/service/storage/storage.factory";
import { createVideo } from "#src/shared/service/video/video.factory";

export type ServicesType = ReturnType<typeof createServices>;

export function createServices(env: EnvType, logger: LoggerType) {
  return {
    email: createEmail(env),
    storage: createStorage(env),
    realtime: createRealtime(env, logger),
    video: createVideo(env, logger),
    google: createGoogle(env),
    job: createJob(env, logger),
    analytics: createAnalytics(env, logger),
  };
}
