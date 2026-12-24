import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { DbClientType } from "#src/client";
import { accountTable, userTable } from "#src/schema/auth.schema";

type SeedUserType = Pick<typeof userTable.$inferInsert, "name" | "email" | "role"> & { passwordHash: string };

export async function seedUser(
  db: DbClientType,
  { name, email, role, passwordHash }: SeedUserType,
): Promise<string> {
  const [user] = await db
    .insert(userTable)
    .values({ id: randomUUID(), name, email, role, emailVerified: true })
    .onConflictDoUpdate({ target: userTable.email, set: { role, emailVerified: true } })
    .returning({ id: userTable.id });
  if (!user) {
    throw new Error(`${email} was not saved`);
  }

  await db
    .delete(accountTable)
    .where(and(eq(accountTable.userId, user.id), eq(accountTable.providerId, "credential")));
  await db.insert(accountTable).values({
    id: randomUUID(),
    accountId: user.id,
    providerId: "credential",
    userId: user.id,
    password: passwordHash,
  });
  return user.id;
}
