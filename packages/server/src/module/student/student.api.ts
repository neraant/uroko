import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { StudentLinkDrizzleRepository } from "#src/module/student/infrastructure/student-link.drizzle.repository";
import { studentRouter } from "#src/module/student/transport/student.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createStudentModule({ db }: { db: DatabaseType }) {
  return {
    api: {
      links: (client: DbClientType = db) => new StudentLinkDrizzleRepository(client),
    },
    router: studentRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
