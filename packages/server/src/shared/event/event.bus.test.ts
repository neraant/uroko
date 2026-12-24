import type { TransactionType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createTransactionalEventBus } from "#src/shared/event/event.bus";

let database: Awaited<ReturnType<typeof createTestDatabase>>;

beforeAll(async () => {
  database = await createTestDatabase();
});

afterAll(async () => {
  await database.drop();
});

const insertUser = async (tx: TransactionType, id: string) => {
  await tx.insert(userTable).values({ id, name: id, email: `${id}@example.com`, role: "tutor" });
};

it("saves the publisher and every handler together, or nothing if one handler fails", async () => {
  const bus = createTransactionalEventBus<TransactionType>();
  let isBroken = true;
  bus.subscribe({ "user.blocked": (event, tx) => insertUser(tx, `first-${event.userId}`) });
  bus.subscribe({
    "user.blocked": async (_event, tx) => {
      await insertUser(tx, "second");
      if (isBroken) {
        throw new Error("handler failed");
      }
    },
    "group.created": () => Promise.reject(new Error("not subscribed to this event")),
  });
  const block = () =>
    database.db.transaction(async (tx) => {
      await insertUser(tx, "publisher");
      await bus.publish(tx, { type: "user.blocked", actorId: null, userId: "user-1" });
    });

  await expect(block()).rejects.toThrow("handler failed");
  expect(await database.db.$count(userTable)).toBe(0);

  isBroken = false;
  await block();
  const users = await database.db.select({ id: userTable.id }).from(userTable);
  expect(users.map(({ id }) => id).sort()).toEqual(["first-user-1", "publisher", "second"]);
});
