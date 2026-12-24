import type { ExamplePageType } from "@workspace/contract/example/example.schema";
import type { PaginationInputType } from "@workspace/contract/shared/pagination.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ExampleRepositoryType } from "#src/module/example/application/port/example.port";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListExamplesUseCase {
  constructor(private readonly examples: ExampleRepositoryType) {}

  async execute({ workspace }: ScopeType, { cursor, limit }: PaginationInputType): Promise<ExamplePageType> {
    const rows = await this.examples.listByOwner({
      ownerId: workspace.userId,
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    return toPage(rows, limit);
  }
}
