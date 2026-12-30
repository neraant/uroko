import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import type { BillingApiType } from "#src/module/billing/billing.api";
import type { GroupApiType } from "#src/module/group/group.api";
import type { LessonApiType } from "#src/module/lesson/lesson.api";
import type { ProfileApiType } from "#src/module/profile/profile.api";
import { CreateStudentUseCase } from "#src/module/student/application/create-student.use-case";
import { GetStudentUseCase } from "#src/module/student/application/get-student.use-case";
import { ListStudentOptionsUseCase } from "#src/module/student/application/list-student-options.use-case";
import { ListStudentsUseCase } from "#src/module/student/application/list-students.use-case";
import { ListSubjectsUseCase } from "#src/module/student/application/list-subjects.use-case";
import { StudentRelationQuery } from "#src/module/student/application/student-relation.query";
import { UpdateStudentUseCase } from "#src/module/student/application/update-student.use-case";
import { StudentLinkDrizzleRepository } from "#src/module/student/infrastructure/student-link.drizzle.repository";
import { StudentRelationDrizzleRepository } from "#src/module/student/infrastructure/student-relation.drizzle.repository";
import {
  createStudentTransaction,
  StudentDrizzleRepository,
} from "#src/module/student/infrastructure/student.drizzle.repository";
import { createStudentRouter } from "#src/module/student/transport/student.router";
import type { AppModuleType } from "#src/shared/module/app.module";

type StudentReadsType = Pick<StudentRelationQuery, "find" | "listOfTutor" | "listOfTutorWithAnyAccess" | "listOfUser">;

export type StudentApiType = StudentReadsType & {
  bindTo: (client: DbClientType) => StudentReadsType & Pick<StudentRelationQuery, "findForUpdate">;
  /** Connects a card to an account and disconnects it, only for the `invitation` module. */
  links: (client?: DbClientType) => StudentLinkDrizzleRepository;
};

type StudentModuleDepsType = {
  db: DatabaseType;
  modules: () => {
    billing: { api: BillingApiType };
    group: { api: GroupApiType };
    lesson: { api: LessonApiType };
    profile: { api: ProfileApiType };
  };
};

const createReads = (client: DbClientType) => new StudentRelationQuery(new StudentRelationDrizzleRepository(client));

export function createStudentModule({ db, modules }: StudentModuleDepsType) {
  const api: StudentApiType = Object.assign(createReads(db), {
    bindTo: createReads,
    links: (client: DbClientType = db) => new StudentLinkDrizzleRepository(client),
  });
  const students = new StudentDrizzleRepository(db);

  return {
    api,
    router: createStudentRouter({
      createStudent: new CreateStudentUseCase(students, () => modules().profile.api),
      getStudent: new GetStudentUseCase(students),
      listStudentOptions: new ListStudentOptionsUseCase(new StudentRelationDrizzleRepository(db)),
      listStudents: new ListStudentsUseCase(
        students,
        () => modules().lesson.api,
        () => modules().group.api,
        () => modules().billing.api,
      ),
      listSubjects: new ListSubjectsUseCase(students),
      updateStudent: new UpdateStudentUseCase(createStudentTransaction(db, (tx) => modules().billing.api.bindTo(tx))),
    }),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
