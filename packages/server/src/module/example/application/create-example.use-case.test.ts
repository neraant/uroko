import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { ExampleErrorCode } from "@workspace/contract/example/example.error-code";
import { userTable } from "@workspace/database/schema/auth.schema";
import { exampleTable } from "@workspace/database/schema/example.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CreateExampleUseCase } from "#src/module/example/application/create-example.use-case";
import { ListExamplesUseCase } from "#src/module/example/application/list-examples.use-case";
import { ExampleDrizzleRepository } from "#src/module/example/infrastructure/example.drizzle.repository";
import { ConflictError } from "#src/shared/error/app.error";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevRealtime } from "#src/shared/service/realtime/realtime.dev.adapter";

const owner: ActorType = { userId: "user-1", email: "owner@example.com", name: "Owner", role: UserRole.Tutor };
const scope: ScopeType = { actor: owner, workspace: owner };

describe("CreateExampleUseCase", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let listExamples: ListExamplesUseCase;
  let useCase: CreateExampleUseCase;

  beforeAll(async () => {
    database = await createTestDatabase();
    await database.db
      .insert(userTable)
      .values({ id: owner.userId, email: owner.email, name: owner.name, role: owner.role });
    const examples = new ExampleDrizzleRepository(database.db);
    listExamples = new ListExamplesUseCase(examples);
    useCase = new CreateExampleUseCase(examples, createDevRealtime(createLogger("silent")));
  });

  beforeEach(async () => {
    await database.db.delete(exampleTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  it("creates an example that can be read back", async () => {
    const created = await useCase.execute(scope, { title: "First" });

    expect(created.title).toBe("First");
    expect(await listExamples.execute(scope, { limit: 20 })).toEqual({ items: [created], nextCursor: null });
  });

  it("lets exactly one of several concurrent duplicates succeed", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => useCase.execute(scope, { title: "Race" })),
    );

    const failures = results.filter((result) => result.status === "rejected");
    expect(failures).toHaveLength(4);
    for (const failure of failures) {
      expect(failure.reason).toBeInstanceOf(ConflictError);
      expect(failure.reason).toMatchObject({ code: ExampleErrorCode.TitleTaken });
    }
    expect(await database.db.$count(exampleTable)).toBe(1);
  });
});
