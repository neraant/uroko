import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { studentContract } from "@workspace/contract/student/student.contract";
import type { ListStudentOptionsUseCase } from "#src/module/student/application/list-student-options.use-case";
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

type StudentRouterDepsType = { listStudentOptions: ListStudentOptionsUseCase };

export function createStudentRouter({ listStudentOptions }: StudentRouterDepsType) {
  return os.router({
    options: os.options.handler(({ context }) => listStudentOptions.execute(context.scope)),
  });
}
