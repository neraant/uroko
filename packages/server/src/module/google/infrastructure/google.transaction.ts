import type { DatabaseType, DbClientType } from "@workspace/database/client";
import type { GoogleTransactionType } from "#src/module/google/application/port/google.port";
import { GoogleConnectionDrizzleRepository } from "#src/module/google/infrastructure/google-connection.drizzle.repository";
import { GoogleEventDrizzleRepository } from "#src/module/google/infrastructure/google-event.drizzle.repository";
import type { SecretBoxType } from "#src/module/google/infrastructure/secret-box";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

export type OutboxBinderType = { bindTo: (client: DbClientType) => OutboxPortType };

export const createGoogleTransaction =
  (db: DatabaseType, box: SecretBoxType, outbox: OutboxBinderType): GoogleTransactionType =>
  (work) =>
    db.transaction((tx) =>
      work({
        connections: new GoogleConnectionDrizzleRepository(tx, box),
        events: new GoogleEventDrizzleRepository(tx),
        outbox: outbox.bindTo(tx),
      }),
    );
