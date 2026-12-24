import type { ExampleDtoType } from "@workspace/contract/example/example.schema";
import type { DatabaseType, DbClientType } from "@workspace/database/client";
import { exampleTable } from "@workspace/database/schema/example.schema";
import { and, desc, eq, sql } from "drizzle-orm";
import type {
  ExampleRepositoryType,
  ExampleTransactionType,
  ListExamplesQueryType,
} from "#src/module/example/application/port/example.port";
import type { ExampleType } from "#src/module/example/domain/example.entity";
import { ExampleErrors } from "#src/module/example/domain/example.error";
import { isUniqueViolation } from "#src/shared/database/query-error";

export class ExampleDrizzleRepository implements ExampleRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(example: ExampleType): Promise<void> {
    await this.db.insert(exampleTable).values(example).catch(rejectTakenTitle);
  }

  async findByIdForUpdate(id: string): Promise<ExampleType | null> {
    const [example] = await this.db.select().from(exampleTable).where(eq(exampleTable.id, id)).for("update");
    return example ?? null;
  }

  async update({ id, ...changes }: ExampleType): Promise<void> {
    await this.db.update(exampleTable).set(changes).where(eq(exampleTable.id, id)).catch(rejectTakenTitle);
  }

  async listByOwner({ ownerId, after, limit }: ListExamplesQueryType): Promise<ExampleDtoType[]> {
    const { id, title, createdAt } = exampleTable;
    const isAfter =
      after && sql`(${createdAt}, ${id}) < (${after.createdAt.toISOString()}::timestamptz, ${after.id}::uuid)`;
    return this.db
      .select({ id, title, createdAt })
      .from(exampleTable)
      .where(and(eq(exampleTable.ownerId, ownerId), isAfter))
      .orderBy(desc(createdAt), desc(id))
      .limit(limit);
  }
}

export const createExampleTransaction =
  (db: DatabaseType): ExampleTransactionType =>
  (work) =>
    db.transaction((tx) => work({ examples: new ExampleDrizzleRepository(tx) }));

function rejectTakenTitle(err: unknown): never {
  throw isUniqueViolation(err, "example_owner_title_unique") ? ExampleErrors.titleTaken() : err;
}
