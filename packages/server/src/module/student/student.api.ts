import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { ListStudentOptionsUseCase } from "#src/module/student/application/list-student-options.use-case";
import { StudentRelationQuery } from "#src/module/student/application/student-relation.query";
import { StudentLinkDrizzleRepository } from "#src/module/student/infrastructure/student-link.drizzle.repository";
import { StudentRelationDrizzleRepository } from "#src/module/student/infrastructure/student-relation.drizzle.repository";
import { createStudentRouter } from "#src/module/student/transport/student.router";
import type { AppModuleType } from "#src/shared/module/app.module";

type StudentReadsType = Pick<StudentRelationQuery, "find" | "listOfTutor" | "listOfUser">;

export type StudentApiType = StudentReadsType & {
  /** The same reads inside a transaction. */
  bindTo: (client: DbClientType) => StudentReadsType;
  /** Connects a card to an account and disconnects it, only for the `invitation` module. */
  links: (client?: DbClientType) => StudentLinkDrizzleRepository;
};

const createReads = (client: DbClientType) => new StudentRelationQuery(new StudentRelationDrizzleRepository(client));

export function createStudentModule({ db }: { db: DatabaseType }) {
  const api: StudentApiType = Object.assign(createReads(db), {
    bindTo: createReads,
    links: (client: DbClientType = db) => new StudentLinkDrizzleRepository(client),
  });

  return {
    api,
    router: createStudentRouter({
      listStudentOptions: new ListStudentOptionsUseCase(new StudentRelationDrizzleRepository(db)),
    }),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
