import type { DatabaseType, TransactionType } from "@workspace/database/client";
import { CreateStudentUseCase } from "#src/module/student/application/create-student.use-case";
import { GetStudentUseCase } from "#src/module/student/application/get-student.use-case";
import { ListStudentsUseCase } from "#src/module/student/application/list-students.use-case";
import { ListSubjectsUseCase } from "#src/module/student/application/list-subjects.use-case";
import { UpdateStudentUseCase } from "#src/module/student/application/update-student.use-case";
import {
  createStudentTransaction,
  StudentDrizzleRepository,
} from "#src/module/student/infrastructure/student.drizzle.repository";
import { createStudentRouter } from "#src/module/student/transport/student.router";
import type { AppModuleType } from "#src/shared/module/app.module";

export function createStudentModule({ db }: { db: DatabaseType }) {
  const students = new StudentDrizzleRepository(db);

  return {
    api: {},
    router: createStudentRouter({
      createStudent: new CreateStudentUseCase(students),
      getStudent: new GetStudentUseCase(students),
      listStudents: new ListStudentsUseCase(students),
      listSubjects: new ListSubjectsUseCase(students),
      updateStudent: new UpdateStudentUseCase(createStudentTransaction(db)),
    }),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
