import type { ExampleDtoType } from "@workspace/contract/example/example.schema";
import type { ExampleType } from "#src/module/example/domain/example.entity";

export function toExampleDto({ id, title, createdAt }: ExampleType): ExampleDtoType {
  return { id, title, createdAt };
}
