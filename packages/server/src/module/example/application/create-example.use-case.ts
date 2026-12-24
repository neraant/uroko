import { randomUUID } from "node:crypto";
import type { ActorType } from "@workspace/contract/auth/auth.schema";
import type { CreateExampleInputType, ExampleDtoType } from "@workspace/contract/example/example.schema";
import { toExampleDto } from "#src/module/example/application/mapper/example.mapper";
import type { ExampleRepositoryType } from "#src/module/example/application/port/example.port";
import type { ExampleType } from "#src/module/example/domain/example.entity";

export class CreateExampleUseCase {
  constructor(private readonly examples: ExampleRepositoryType) {}

  async execute(actor: ActorType, { title }: CreateExampleInputType): Promise<ExampleDtoType> {
    const example: ExampleType = { id: randomUUID(), ownerId: actor.userId, title, createdAt: new Date() };
    await this.examples.insert(example);
    return toExampleDto(example);
  }
}
