import { hashPassword } from "better-auth/crypto";
import { createDatabase } from "#src/client";
import { accountTable, userTable } from "#src/schema/auth.schema";
import { assertLocalDatabase, getMigrationUrl } from "./env";
import { seedExamples } from "./seed-example"; // TEMPLATE-EXAMPLE

const PASSWORD = "password123";
const USERS = [
  { id: "seed-admin", name: "Admin", email: "admin@example.com", role: "admin" },
  { id: "seed-user", name: "User", email: "user@example.com", role: "user" },
];

const url = getMigrationUrl();
assertLocalDatabase(url);
const { db, close } = createDatabase(url);

try {
  const password = await hashPassword(PASSWORD);

  await db.transaction(async (tx) => {
    await tx.insert(userTable).values(USERS).onConflictDoNothing();
    await tx
      .insert(accountTable)
      .values(USERS.map(({ id }) => ({ id, accountId: id, providerId: "credential", userId: id, password })))
      .onConflictDoNothing();
    await seedExamples(tx, "seed-user"); // TEMPLATE-EXAMPLE
  });

  console.log(`Seeded ${USERS.map(({ email }) => email).join(", ")} with the password "${PASSWORD}"`);
} finally {
  await close();
}
