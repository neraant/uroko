import { canEditExample } from "@workspace/contract/example/example.permission";
import type { ExampleDtoType, RenameExampleInputType } from "@workspace/contract/example/example.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toExampleDto } from "#src/module/example/application/mapper/example.mapper";
import type { ExampleTransactionType } from "#src/module/example/application/port/example.port";
import { ExampleErrors } from "#src/module/example/domain/example.error";

export class RenameExampleUseCase {
  constructor(private readonly transaction: ExampleTransactionType) {}

  async execute(scope: ScopeType, input: RenameExampleInputType): Promise<ExampleDtoType> {
    return this.transaction(async ({ examples }) => {
      const example = await examples.findByIdForUpdate(input.id);
      // The same answer in both cases, otherwise anyone could find out which ids exist.
      if (!example || !canEditExample(scope, example)) {
        throw ExampleErrors.notFound();
      }

      const renamed = { ...example, title: input.title };
      await examples.update(renamed);
      return toExampleDto(renamed);
    });
  }
}
