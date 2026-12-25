import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import type { GroupApiType } from "#src/module/group/group.api";
import { FindOverlapsUseCase } from "#src/module/lesson/application/find-overlaps.use-case";
import { LessonAccessQuery } from "#src/module/lesson/application/lesson-access.query";
import { SyncGroupMembersUseCase } from "#src/module/lesson/application/sync-group-members.use-case";
import { LessonAccessDrizzleRepository } from "#src/module/lesson/infrastructure/lesson-access.drizzle.repository";
import { LessonDrizzleRepository } from "#src/module/lesson/infrastructure/lesson.drizzle.repository";
import { createLessonRouter } from "#src/module/lesson/transport/lesson.router";
import type { StudentApiType } from "#src/module/student/student.api";
import type { AppModuleType } from "#src/shared/module/app.module";

type LessonReadsType = Pick<LessonAccessQuery, "find" | "open" | "listNext">;

export type LessonApiType = LessonReadsType & {
  /** The same reads inside a transaction. */
  bindTo: (client: DbClientType) => LessonReadsType;
};

type LessonModuleDepsType = {
  db: DatabaseType;
  modules: () => { student: { api: StudentApiType }; group: { api: GroupApiType } };
};

export function createLessonModule({ db, modules }: LessonModuleDepsType) {
  const createReads = (client: DbClientType) =>
    new LessonAccessQuery(new LessonAccessDrizzleRepository(client), () => ({
      students: modules().student.api.bindTo(client),
      groups: modules().group.api.bindTo(client),
    }));
  const api: LessonApiType = Object.assign(createReads(db), { bindTo: createReads });

  return {
    api,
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
