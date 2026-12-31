import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import type { BillingApiType } from "#src/module/billing/billing.api";
import type { GroupApiType } from "#src/module/group/group.api";
import type { LessonApiType } from "#src/module/lesson/lesson.api";
import type { ProfileApiType } from "#src/module/profile/profile.api";
import { ArchiveStudentUseCase } from "#src/module/student/application/archive-student.use-case";
import { CountUpcomingLessonsUseCase } from "#src/module/student/application/count-upcoming-lessons.use-case";
import { CreateStudentUseCase } from "#src/module/student/application/create-student.use-case";
import { GetStudentUseCase } from "#src/module/student/application/get-student.use-case";
import { ListStudentOptionsUseCase } from "#src/module/student/application/list-student-options.use-case";
import { ListStudentsUseCase } from "#src/module/student/application/list-students.use-case";
import { ListSubjectsUseCase } from "#src/module/student/application/list-subjects.use-case";
import { RestoreStudentUseCase } from "#src/module/student/application/restore-student.use-case";
import { StudentRelationQuery } from "#src/module/student/application/student-relation.query";
import { UpdateStudentUseCase } from "#src/module/student/application/update-student.use-case";
import { StudentLinkDrizzleRepository } from "#src/module/student/infrastructure/student-link.drizzle.repository";
import { StudentRelationDrizzleRepository } from "#src/module/student/infrastructure/student-relation.drizzle.repository";
import {
  createStudentTransaction,
  StudentDrizzleRepository,
} from "#src/module/student/infrastructure/student.drizzle.repository";
import { createStudentRouter } from "#src/module/student/transport/student.router";
import type { AppEventType } from "#src/shared/event/app.event";
import type { createTransactionalEventBus } from "#src/shared/event/event.bus";
import { countStudentsOfTutor } from "#src/module/student/infrastructure/student-loss.query";
import type { AppModuleType } from "#src/shared/module/app.module";

type StudentReadsType = Pick<StudentRelationQuery, "find" | "listOfTutor" | "listOfTutorWithAnyAccess" | "listOfUser">;

export type StudentApiType = StudentReadsType & {
  bindTo: (client: DbClientType) => StudentReadsType & Pick<StudentRelationQuery, "findForUpdate">;
  /** Connects a card to an account and disconnects it, only for the `invitation` module. */
  links: (client?: DbClientType) => StudentLinkDrizzleRepository;
};

type StudentModuleDepsType = {
  db: DatabaseType;
  publish: ReturnType<typeof createTransactionalEventBus<TransactionType>>["publish"];
  modules: () => {
    billing: { api: BillingApiType };
    group: { api: GroupApiType };
    lesson: { api: LessonApiType };
    profile: { api: ProfileApiType };
  };
};

const createReads = (client: DbClientType) => new StudentRelationQuery(new StudentRelationDrizzleRepository(client));

export function createStudentModule({ db, publish, modules }: StudentModuleDepsType) {
  const api: StudentApiType = Object.assign(createReads(db), {
    bindTo: createReads,
    links: (client: DbClientType = db) => new StudentLinkDrizzleRepository(client),
  });
  const students = new StudentDrizzleRepository(db);
  const archiveTransaction = createStudentTransaction(db, (tx) => ({
    releaseLessons: modules().lesson.api.bindRelease(tx),
    publish: (event: AppEventType<"student.archived" | "student.restored">) => publish(tx, event),
  }));

  return {
    api,
    router: createStudentRouter({
      archiveStudent: new ArchiveStudentUseCase(archiveTransaction),
      countUpcomingLessons: new CountUpcomingLessonsUseCase(students, () => modules().lesson.api),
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
      restoreStudent: new RestoreStudentUseCase(archiveTransaction),
      updateStudent: new UpdateStudentUseCase(
        createStudentTransaction(db, (tx) => ({ accounts: modules().billing.api.bindTo(tx) })),
      ),
    }),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [
      {
        countLosses: async (userId) => ({
          students: await countStudentsOfTutor(db, userId),
          tutors: (await api.listOfUser(userId)).length,
        }),
      },
    ],
  } satisfies AppModuleType<TransactionType>;
}
