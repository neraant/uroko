import { implement } from "@orpc/server";
import { exampleContract } from "@workspace/contract/example/example.contract";
import type { CreateExampleUseCase } from "#src/module/example/application/create-example.use-case";
import type { ListExamplesUseCase } from "#src/module/example/application/list-examples.use-case";
import type { RenameExampleUseCase } from "#src/module/example/application/rename-example.use-case";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(exampleContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);

type ExampleRouterDepsType = {
  createExample: CreateExampleUseCase;
  listExamples: ListExamplesUseCase;
  renameExample: RenameExampleUseCase;
};

export function createExampleRouter({ createExample, listExamples, renameExample }: ExampleRouterDepsType) {
  return os.router({
    create: os.create.handler(({ input, context }) => createExample.execute(context.actor, input)),
    list: os.list.handler(({ input, context }) => listExamples.execute(context.actor, input)),
    rename: os.rename.handler(({ input, context }) => renameExample.execute(context.actor, input)),
  });
}
