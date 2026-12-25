import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { studentContract } from "@workspace/contract/student/student.contract";
import type { CreateStudentUseCase } from "#src/module/student/application/create-student.use-case";
import type { GetStudentUseCase } from "#src/module/student/application/get-student.use-case";
import type { ListStudentOptionsUseCase } from "#src/module/student/application/list-student-options.use-case";
import type { ListStudentsUseCase } from "#src/module/student/application/list-students.use-case";
import type { ListSubjectsUseCase } from "#src/module/student/application/list-subjects.use-case";
import type { UpdateStudentUseCase } from "#src/module/student/application/update-student.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const os = implement(studentContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware)
  .use(requireWorkspaceRole(UserRole.Tutor));

type StudentRouterDepsType = {
  createStudent: CreateStudentUseCase;
  getStudent: GetStudentUseCase;
  listStudentOptions: ListStudentOptionsUseCase;
  listStudents: ListStudentsUseCase;
  listSubjects: ListSubjectsUseCase;
  updateStudent: UpdateStudentUseCase;
};

export function createStudentRouter(deps: StudentRouterDepsType) {
  const { createStudent, getStudent, listStudentOptions, listStudents, listSubjects, updateStudent } = deps;

  return os.router({
    create: os.create.handler(({ input, context }) => createStudent.execute(context.scope, input)),
    get: os.get.handler(({ input, context }) => getStudent.execute(context.scope, input)),
    list: os.list.handler(({ input, context }) => listStudents.execute(context.scope, input)),
    listSubjects: os.listSubjects.handler(({ context }) => listSubjects.execute(context.scope)),
    options: os.options.handler(({ context }) => listStudentOptions.execute(context.scope)),
    update: os.update.handler(({ input, context }) => updateStudent.execute(context.scope, input)),
  });
}
