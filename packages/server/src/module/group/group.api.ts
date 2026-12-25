import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { GroupDetailsQuery } from "#src/module/group/application/group-details.query";
import { ListGroupOptionsUseCase } from "#src/module/group/application/list-group-options.use-case";
import { GroupDetailsDrizzleRepository } from "#src/module/group/infrastructure/group-details.drizzle.repository";
import { createGroupRouter } from "#src/module/group/transport/group.router";
import type { StudentApiType } from "#src/module/student/student.api";
import type { AppModuleType } from "#src/shared/module/app.module";

type GroupReadsType = Pick<GroupDetailsQuery, "find" | "findOfTutor" | "isMember" | "listGroupIds" | "listNames">;

export type GroupApiType = GroupReadsType & {
  /** The same reads inside a transaction. */
  bindTo: (client: DbClientType) => GroupReadsType;
};

type GroupModuleDepsType = {
  db: DatabaseType;
  modules: () => { student: { api: StudentApiType } };
};

export function createGroupModule({ db, modules }: GroupModuleDepsType) {
  const createReads = (client: DbClientType) =>
    new GroupDetailsQuery(new GroupDetailsDrizzleRepository(client), () => modules().student.api.bindTo(client));
  const api: GroupApiType = Object.assign(createReads(db), { bindTo: createReads });

  return {
    api,
    router: createGroupRouter({ listGroupOptions: new ListGroupOptionsUseCase(new GroupDetailsDrizzleRepository(db)) }),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
