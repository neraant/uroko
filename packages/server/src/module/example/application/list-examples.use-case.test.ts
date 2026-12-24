import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { exampleTable } from "@workspace/database/schema/example.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ListExamplesUseCase } from "#src/module/example/application/list-examples.use-case";
import { ExampleDrizzleRepository } from "#src/module/example/infrastructure/example.drizzle.repository";

const owner: ActorType = { userId: "user-1", email: "owner@example.com", name: "Owner", role: UserRole.Tutor };
const admin: ActorType = { userId: "admin-1", email: "admin@example.com", name: "Admin", role: UserRole.Admin };
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });

describe("ListExamplesUseCase", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let useCase: ListExamplesUseCase;

  beforeAll(async () => {
    database = await createTestDatabase();
    await database.db
      .insert(userTable)
      .values([owner, admin].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    useCase = new ListExamplesUseCase(new ExampleDrizzleRepository(database.db));
  });

  beforeEach(async () => {
    await database.db.delete(exampleTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  async function insertExamples(ownerId: string, rows: { title: string; createdAt: string }[]): Promise<void> {
    await database.db
      .insert(exampleTable)
      .values(rows.map(({ title, createdAt }) => ({ id: randomUUID(), ownerId, title, createdAt: sql`${createdAt}` })));
  }

  async function readPages(limit: number): Promise<string[][]> {
    const pages: string[][] = [];
    let cursor: string | undefined;
    do {
      const { items, nextCursor } = await useCase.execute(toScope(owner), { limit, cursor });
      pages.push(items.map(({ title }) => title));
      cursor = nextCursor ?? undefined;
    } while (cursor !== undefined && pages.length < 20);
    return pages;
  }

  it("pages from the newest to the oldest", async () => {
    await insertExamples(owner.userId, [
      { title: "2nd", createdAt: "2026-01-02T00:00:00Z" },
      { title: "4th", createdAt: "2026-01-04T00:00:00Z" },
      { title: "1st", createdAt: "2026-01-01T00:00:00Z" },
      { title: "3rd", createdAt: "2026-01-03T00:00:00Z" },
    ]);

    expect(await readPages(3)).toEqual([["4th", "3rd", "2nd"], ["1st"]]);
    expect(await readPages(2)).toEqual([
      ["4th", "3rd"],
      ["2nd", "1st"],
    ]);
  });

  it.each([
    ["equal", ["2026-01-01T00:00:00.123Z", "2026-01-01T00:00:00.123Z", "2026-01-01T00:00:00.123Z"]],
    [
      "less than a millisecond apart",
      ["2026-01-01T00:00:00.123100Z", "2026-01-01T00:00:00.123200Z", "2026-01-01T00:00:00.123300Z"],
    ],
  ])("neither skips nor repeats rows whose creation times are %s", async (_name, times) => {
    await insertExamples(
      owner.userId,
      times.map((createdAt, index) => ({ title: `Row ${index}`, createdAt })),
    );

    const pages = await readPages(1);

    expect(pages).toHaveLength(3);
    expect(pages.flat().sort()).toEqual(["Row 0", "Row 1", "Row 2"]);
  });

  it("shows an admin the examples of the open workspace only", async () => {
    await insertExamples(owner.userId, [{ title: "Private", createdAt: "2026-01-01T00:00:00Z" }]);

    const opened = await useCase.execute(toScope(admin, owner), { limit: 20 });

    expect(opened.items.map(({ title }) => title)).toEqual(["Private"]);
    expect(await useCase.execute(toScope(admin), { limit: 20 })).toEqual({ items: [], nextCursor: null });
  });
});
