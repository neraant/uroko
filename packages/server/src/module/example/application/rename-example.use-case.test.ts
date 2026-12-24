import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { ExampleErrorCode } from "@workspace/contract/example/example.error-code";
import { userTable } from "@workspace/database/schema/auth.schema";
import { exampleTable } from "@workspace/database/schema/example.schema";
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

const owner: ActorType = { userId: "user-1", email: "owner@example.com", name: "Owner", role: UserRole.Tutor };
const otherOwner: ActorType = { userId: "user-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const admin: ActorType = { userId: "admin-1", email: "admin@example.com", name: "Admin", role: UserRole.Admin };
const MISSING_ID = "00000000-0000-4000-8000-000000000000";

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
    createExample = new CreateExampleUseCase(examples);
    listExamples = new ListExamplesUseCase(examples);
    useCase = new RenameExampleUseCase(createExampleTransaction(db));
  });

  beforeEach(async () => {
    await database.db.delete(exampleTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  async function readTitles(actor: ActorType): Promise<string[]> {
    const { items } = await listExamples.execute(actor, { limit: 100 });
    return items.map(({ title }) => title).sort();
  }

  it("renames an example of the actor", async () => {
    const created = await createExample.execute(owner, { title: "Old" });

    const renamed = await useCase.execute(owner, { id: created.id, title: "New" });

    expect(renamed).toEqual({ ...created, title: "New" });
    expect(await listExamples.execute(owner, { limit: 100 })).toEqual({ items: [renamed], nextCursor: null });
  });

  it("lets an admin rename an example of another user, who stays its owner", async () => {
    const { id } = await createExample.execute(owner, { title: "Old" });

    await useCase.execute(admin, { id, title: "Moderated" });

    expect(await readTitles(owner)).toEqual(["Moderated"]);
    expect(await readTitles(admin)).toEqual([]);
  });

  it("answers the same for another user's example and for a missing one", async () => {
    const { id } = await createExample.execute(owner, { title: "Private" });

    const foreign: unknown = await useCase.execute(otherOwner, { id, title: "Stolen" }).catch((err: unknown) => err);
    const missing: unknown = await useCase
      .execute(otherOwner, { id: MISSING_ID, title: "Stolen" })
      .catch((err: unknown) => err);

    expect(foreign).toBeInstanceOf(NotFoundError);
    expect(foreign).toMatchObject({ code: ExampleErrorCode.NotFound });
    expect(foreign).toEqual(missing);
    expect(await readTitles(owner)).toEqual(["Private"]);
  });

  it("rejects a title that the owner already uses", async () => {
    await createExample.execute(owner, { title: "Taken" });
    const { id } = await createExample.execute(owner, { title: "Old" });

    const renaming = useCase.execute(owner, { id, title: "Taken" });

    await expect(renaming).rejects.toBeInstanceOf(ConflictError);
    await expect(renaming).rejects.toMatchObject({ code: ExampleErrorCode.TitleTaken });
    expect(await readTitles(owner)).toEqual(["Old", "Taken"]);
  });
});
