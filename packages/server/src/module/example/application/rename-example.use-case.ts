import { canEditExample } from "@workspace/contract/example/example.permission";
import type { ExampleDtoType, RenameExampleInputType } from "@workspace/contract/example/example.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toExampleDto } from "#src/module/example/application/mapper/example.mapper";
import type { ExampleTransactionType } from "#src/module/example/application/port/example.port";
import { ExampleErrors } from "#src/module/example/domain/example.error";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

export class RenameExampleUseCase {
  constructor(
    private readonly transaction: ExampleTransactionType,
    private readonly realtime: Pick<RealtimePortType, "publish">,
  ) {}

  async execute(scope: ScopeType, input: RenameExampleInputType): Promise<ExampleDtoType> {
    const renamed = await this.transaction(async ({ examples }) => {
      const example = await examples.findByIdForUpdate(input.id);
      // The same answer in both cases, otherwise anyone could find out which ids exist.
      if (!example || !canEditExample(scope, example)) {
        throw ExampleErrors.notFound();
      }

      const changed = { ...example, title: input.title };
      await examples.update(changed);
      return changed;
    });
    await this.realtime.publish(`user:${renamed.ownerId}`, { type: "example.changed" });
    return toExampleDto(renamed);
  }
}
