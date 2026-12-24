import type { ExampleDtoType } from "@workspace/contract/example/example.schema";
import type { ExampleType } from "#src/module/example/domain/example.entity";
import type { KeysetType } from "#src/shared/pagination/keyset.cursor";

export type ListExamplesQueryType = {
  ownerId: string;
  after?: KeysetType;
  limit: number;
};

export type ExampleRepositoryType = {
  insert(example: ExampleType): Promise<void>;
  findByIdForUpdate(id: string): Promise<ExampleType | null>;
  update(example: ExampleType): Promise<void>;
  listByOwner(query: ListExamplesQueryType): Promise<ExampleDtoType[]>;
};

export type ExampleTransactionType = <T>(
  work: (repos: { examples: ExampleRepositoryType }) => Promise<T>,
) => Promise<T>;
