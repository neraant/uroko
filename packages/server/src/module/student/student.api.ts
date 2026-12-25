import type { TransactionType } from "@workspace/database/client";
import { studentRouter } from "#src/module/student/transport/student.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createStudentModule() {
  return {
    api: {},
    router: studentRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
