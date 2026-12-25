import { hashPassword } from "better-auth/crypto";
import { createDatabase } from "#src/client";
import { assertLocalDatabase, getMigrationUrl } from "./env";
import { seedChats } from "./seed-chats";
import { seedExamples } from "./seed-example"; // TEMPLATE-EXAMPLE
import { seedPeople } from "./seed-people";

const PASSWORD = "password123";

const url = getMigrationUrl();
assertLocalDatabase(url);
const { db, close } = createDatabase(url);

try {
  const passwordHash = await hashPassword(PASSWORD);

  await db.transaction(async (tx) => {
    const people = await seedPeople(tx, passwordHash);
    await seedChats(tx, people);
    await seedExamples(tx, people.tutorId); // TEMPLATE-EXAMPLE
  });

  console.log(`Seeded the accounts from README.md with the password "${PASSWORD}"`);
} finally {
  await close();
}
