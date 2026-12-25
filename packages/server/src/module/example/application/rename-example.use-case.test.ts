import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { ExampleErrorCode } from "@workspace/contract/example/example.error-code";
import { userTable } from "@workspace/database/schema/auth.schema";
import { exampleTable } from "@workspace/database/schema/example.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CreateExampleUseCase } from "#src/module/example/application/create-example.use-case";
import { ListExamplesUseCase } from "#src/module/example/application/list-examples.use-case";
import { RenameExampleUseCase } from "#src/module/example/application/rename-example.use-case";
import {
  createExampleTransaction,
  ExampleDrizzleRepository,
} from "#src/module/example/infrastructure/example.drizzle.repository";
import { ConflictError, NotFoundError } from "#src/shared/error/app.error";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevRealtime } from "#src/shared/service/realtime/realtime.dev.adapter";

const owner: ActorType = { userId: "user-1", email: "owner@example.com", name: "Owner", role: UserRole.Tutor };
const otherOwner: ActorType = { userId: "user-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const admin: ActorType = { userId: "admin-1", email: "admin@example.com", name: "Admin", role: UserRole.Admin };
const MISSING_ID = "00000000-0000-4000-8000-000000000000";
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });

describe("RenameExampleUseCase", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let createExample: CreateExampleUseCase;
  let listExamples: ListExamplesUseCase;
  let useCase: RenameExampleUseCase;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db
      .insert(userTable)
      .values([owner, otherOwner, admin].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    const examples = new ExampleDrizzleRepository(db);
    createExample = new CreateExampleUseCase(examples, createDevRealtime(createLogger("silent")));
    listExamples = new ListExamplesUseCase(examples);
    useCase = new RenameExampleUseCase(createExampleTransaction(db), createDevRealtime(createLogger("silent")));
  });

  beforeEach(async () => {
    await database.db.delete(exampleTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  async function readTitles(actor: ActorType): Promise<string[]> {
    const { items } = await listExamples.execute(toScope(actor), { limit: 100 });
    return items.map(({ title }) => title).sort();
  }

  it("renames an example of the actor", async () => {
    const created = await createExample.execute(toScope(owner), { title: "Old" });

    const renamed = await useCase.execute(toScope(owner), { id: created.id, title: "New" });

    expect(renamed).toEqual({ ...created, title: "New" });
    expect(await listExamples.execute(toScope(owner), { limit: 100 })).toEqual({ items: [renamed], nextCursor: null });
  });

  it("lets an admin rename an example only in the workspace of its owner", async () => {
    const { id } = await createExample.execute(toScope(owner), { title: "Old" });

    await useCase.execute(toScope(admin, owner), { id, title: "Moderated" });
    const outside = [toScope(admin), toScope(admin, otherOwner)].map((scope) =>
      useCase.execute(scope, { id, title: "Stolen" }),
    );

    for (const renaming of outside) {
      await expect(renaming).rejects.toBeInstanceOf(NotFoundError);
    }
    expect(await readTitles(owner)).toEqual(["Moderated"]);
  });

  it("answers the same for another user's example and for a missing one", async () => {
    const { id } = await createExample.execute(toScope(owner), { title: "Private" });

    const foreign: unknown = await useCase
      .execute(toScope(otherOwner), { id, title: "Stolen" })
      .catch((err: unknown) => err);
    const missing: unknown = await useCase
      .execute(toScope(otherOwner), { id: MISSING_ID, title: "Stolen" })
      .catch((err: unknown) => err);

    expect(foreign).toBeInstanceOf(NotFoundError);
    expect(foreign).toMatchObject({ code: ExampleErrorCode.NotFound });
    expect(foreign).toEqual(missing);
    expect(await readTitles(owner)).toEqual(["Private"]);
  });

  it("rejects a title that the owner already uses", async () => {
    await createExample.execute(toScope(owner), { title: "Taken" });
    const { id } = await createExample.execute(toScope(owner), { title: "Old" });

    const renaming = useCase.execute(toScope(owner), { id, title: "Taken" });

    await expect(renaming).rejects.toBeInstanceOf(ConflictError);
    await expect(renaming).rejects.toMatchObject({ code: ExampleErrorCode.TitleTaken });
    expect(await readTitles(owner)).toEqual(["Old", "Taken"]);
  });
});
