import type { DbClientType } from "#src/client";
import { exampleTable } from "#src/schema/example.schema";

const COUNT = 25;

export async function seedExamples(db: DbClientType, ownerId: string): Promise<void> {
  const rows = Array.from({ length: COUNT }, (_, index) => ({
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    ownerId,
    title: `Example ${index + 1}`,
    createdAt: new Date(Date.UTC(2026, 0, index + 1)),
  }));
  await db.insert(exampleTable).values(rows).onConflictDoNothing();
}
