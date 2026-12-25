import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { LessonAccessQuery } from "#src/module/lesson/application/lesson-access.query";
import { LessonAccessDrizzleRepository } from "#src/module/lesson/infrastructure/lesson-access.drizzle.repository";
import { lessonRouter } from "#src/module/lesson/transport/lesson.router";
import type { LessonModulesPortType } from "#src/module/lesson/application/port/lesson-access.port";
import type { AppModuleType } from "#src/shared/module/app.module";

type LessonReadsType = Pick<LessonAccessQuery, "find" | "open" | "listNext" | "listNotEndedIds">;

export type LessonApiType = LessonReadsType & {
  bindTo: (client: DbClientType) => LessonReadsType;
};

type LessonModuleDepsType = {
  db: DatabaseType;
  modules: () => {
    student: { api: { bindTo: (client: DbClientType) => LessonModulesPortType["students"] } };
    group: { api: { bindTo: (client: DbClientType) => LessonModulesPortType["groups"] } };
  };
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
    router: lessonRouter,
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
