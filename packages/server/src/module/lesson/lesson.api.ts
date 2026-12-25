import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import type { GroupApiType } from "#src/module/group/group.api";
import { LessonAccessQuery } from "#src/module/lesson/application/lesson-access.query";
import { SetDiscountUseCase } from "#src/module/lesson/application/set-discount.use-case";
import { LessonAccessDrizzleRepository } from "#src/module/lesson/infrastructure/lesson-access.drizzle.repository";
import {
  createLessonDiscountTransaction,
  type PublishCorrectionType,
} from "#src/module/lesson/infrastructure/lesson-discount.drizzle.repository";
import { lessonRouter } from "#src/module/lesson/transport/lesson.router";
import type { StudentApiType } from "#src/module/student/student.api";
import type { AppModuleType } from "#src/shared/module/app.module";

type LessonReadsType = Pick<LessonAccessQuery, "find" | "open" | "listNext">;

export type LessonApiType = LessonReadsType & {
  /** The same reads inside a transaction. */
  bindTo: (client: DbClientType) => LessonReadsType;
  setDiscount: SetDiscountUseCase["execute"];
};

type LessonModuleDepsType = {
  db: DatabaseType;
  publish: PublishCorrectionType;
  modules: () => { student: { api: StudentApiType }; group: { api: GroupApiType } };
};

export function createLessonModule({ db, publish, modules }: LessonModuleDepsType) {
  const createReads = (client: DbClientType) =>
    new LessonAccessQuery(new LessonAccessDrizzleRepository(client), () => ({
      students: modules().student.api.bindTo(client),
      groups: modules().group.api.bindTo(client),
    }));
  const setDiscount = new SetDiscountUseCase(createLessonDiscountTransaction(db, publish));
  const api: LessonApiType = Object.assign(createReads(db), {
    bindTo: createReads,
    setDiscount: setDiscount.execute.bind(setDiscount),
  });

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
