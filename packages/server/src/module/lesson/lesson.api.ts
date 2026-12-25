import type { DatabaseType, TransactionType } from "@workspace/database/client";
import { FindOverlapsUseCase } from "#src/module/lesson/application/find-overlaps.use-case";
import { SyncGroupMembersUseCase } from "#src/module/lesson/application/sync-group-members.use-case";
import { LessonDrizzleRepository } from "#src/module/lesson/infrastructure/lesson.drizzle.repository";
import { createLessonRouter } from "#src/module/lesson/transport/lesson.router";
import type { AppModuleType } from "#src/shared/module/app.module";

type LessonModuleDepsType = { db: DatabaseType };

export function createLessonModule({ db }: LessonModuleDepsType) {
  return {
    api: {},
    router: createLessonRouter({ findOverlaps: new FindOverlapsUseCase(new LessonDrizzleRepository(db)) }),
    events: {
      "group.memberRemoved": ({ groupId, studentId }, tx) =>
        new SyncGroupMembersUseCase(new LessonDrizzleRepository(tx)).removeMember(groupId, studentId),
    },
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
