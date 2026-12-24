import { implement } from "@orpc/server";
import { exampleContract } from "@workspace/contract/example/example.contract";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { CreateExampleUseCase } from "#src/module/example/application/create-example.use-case";
import type { ListExamplesUseCase } from "#src/module/example/application/list-examples.use-case";
import type { RenameExampleUseCase } from "#src/module/example/application/rename-example.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const os = implement(exampleContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware)
  .use(requireWorkspaceRole(UserRole.Tutor));

type ExampleRouterDepsType = {
  createExample: CreateExampleUseCase;
  listExamples: ListExamplesUseCase;
  renameExample: RenameExampleUseCase;
};

export function createExampleRouter({ createExample, listExamples, renameExample }: ExampleRouterDepsType) {
  return os.router({
    create: os.create.handler(({ input, context }) => createExample.execute(context.scope, input)),
    list: os.list.handler(({ input, context }) => listExamples.execute(context.scope, input)),
    rename: os.rename.handler(({ input, context }) => renameExample.execute(context.scope, input)),
  });
}
