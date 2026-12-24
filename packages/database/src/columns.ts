import { sql } from "drizzle-orm";
import { type AnyPgColumn, bigint, char, customType, timestamp } from "drizzle-orm/pg-core";

// Milliseconds, like a JS Date: with microseconds a pagination cursor skips rows.
export const moment = (name: string) => timestamp(name, { withTimezone: true, precision: 3 });

export const createdAt = moment("created_at").notNull().defaultNow();
export const updatedAt = moment("updated_at")
  .notNull()
  .defaultNow()
  .$onUpdate(() => new Date());

export const minorUnits = (name: string) => bigint(name, { mode: "number" });
export const currencyCode = () => char("currency", { length: 3 }).notNull();

export const isCurrencyCode = (column: AnyPgColumn) => sql`${column} ~ '^[A-Z]{3}$'`;

export const bytea = customType<{ data: Uint8Array; driverData: Buffer }>({
  dataType: () => "bytea",
  toDriver: (value) => Buffer.from(value),
});
