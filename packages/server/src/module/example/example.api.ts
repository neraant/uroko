import type { DatabaseType } from "@workspace/database/client";
import { CreateExampleUseCase } from "#src/module/example/application/create-example.use-case";
import { ListExamplesUseCase } from "#src/module/example/application/list-examples.use-case";
import { RenameExampleUseCase } from "#src/module/example/application/rename-example.use-case";
import {
  createExampleTransaction,
  ExampleDrizzleRepository,
} from "#src/module/example/infrastructure/example.drizzle.repository";
import { createExampleRouter } from "#src/module/example/transport/example.router";

export function createExampleModule(db: DatabaseType) {
  const examples = new ExampleDrizzleRepository(db);

  return {
    router: createExampleRouter({
      createExample: new CreateExampleUseCase(examples),
      listExamples: new ListExamplesUseCase(examples),
      renameExample: new RenameExampleUseCase(createExampleTransaction(db)),
    }),
  };
}
