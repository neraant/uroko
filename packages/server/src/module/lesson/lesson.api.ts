import type { TransactionType } from "@workspace/database/client";
import { lessonRouter } from "#src/module/lesson/transport/lesson.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createLessonModule() {
  return {
    api: {},
    router: lessonRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
