import type { DeletionLossesType } from "@workspace/contract/profile/account-deletion.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { EventHandlersType } from "#src/shared/event/event.bus";
import type { OutboxHandlersType, SweepStepType } from "#src/shared/outbox/outbox.port";

export type AccessCheckType = (scope: ScopeType, id: string) => Promise<boolean>;

export type FileAccessCheckType<TTransaction> = (scope: ScopeType, id: string, tx: TTransaction) => Promise<boolean>;

export type DeletionStepType<TTransaction> = {
  countLosses?: (userId: string) => Promise<DeletionLossesType>;
  /** The user still exists. Queue what lies outside the database: the rows go together with the user. */
  beforeDelete?: (userId: string, tx: TTransaction) => Promise<void>;
};

export type AppModuleType<TTransaction> = {
  api: object;
  router: object;
  events: EventHandlersType<TTransaction>;
  outbox: OutboxHandlersType;
  sweep: SweepStepType[];
  /** By the kind of object a file is attached to, such as `lesson`. The object may be visible only in `tx` so far. */
  fileAccess: Record<string, FileAccessCheckType<TTransaction>>;
  /** By the prefix of the channel, such as `chat` for `chat:<id>`. */
  channels: Record<string, AccessCheckType>;
  deletion: DeletionStepType<TTransaction>[];
};
