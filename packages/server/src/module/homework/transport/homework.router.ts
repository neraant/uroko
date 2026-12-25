import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { homeworkContract } from "@workspace/contract/homework/homework.contract";
import type { CreateHomeworkUseCase } from "#src/module/homework/application/create-homework.use-case";
import type { DeleteHomeworkUseCase } from "#src/module/homework/application/delete-homework.use-case";
import type { GetHomeworkUseCase } from "#src/module/homework/application/get-homework.use-case";
import type { ListHomeworkUseCase } from "#src/module/homework/application/list-homework.use-case";
import type { SaveToLibraryUseCase } from "#src/module/homework/application/save-to-library.use-case";
import type { UpdateHomeworkUseCase } from "#src/module/homework/application/update-homework.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const os = implement(homeworkContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware)
  .use(requireWorkspaceRole(UserRole.Tutor));

type HomeworkRouterDepsType = {
  createHomework: CreateHomeworkUseCase;
  listHomework: ListHomeworkUseCase;
  getHomework: GetHomeworkUseCase;
  updateHomework: UpdateHomeworkUseCase;
  saveToLibrary: SaveToLibraryUseCase;
  deleteHomework: DeleteHomeworkUseCase;
};

export function createHomeworkRouter(useCases: HomeworkRouterDepsType) {
  return os.router({
    create: os.create.handler(({ input, context }) => useCases.createHomework.execute(context.scope, input)),
    list: os.list.handler(({ input, context }) => useCases.listHomework.execute(context.scope, input)),
    get: os.get.handler(({ input, context }) => useCases.getHomework.execute(context.scope, input)),
    update: os.update.handler(({ input, context }) => useCases.updateHomework.execute(context.scope, input)),
    saveToLibrary: os.saveToLibrary.handler(({ input, context }) =>
      useCases.saveToLibrary.execute(context.scope, input),
    ),
    delete: os.delete.handler(({ input, context }) => useCases.deleteHomework.execute(context.scope, input)),
  });
}
