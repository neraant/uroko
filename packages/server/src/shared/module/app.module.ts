import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { EventHandlersType } from "#src/shared/event/event.bus";
import type { OutboxHandlersType, SweepStepType } from "#src/shared/outbox/outbox.port";

export type AccessCheckType = (scope: ScopeType, id: string) => Promise<boolean>;

export type DeletionStepType<TTransaction> = {
  countLosses: (userId: string) => Promise<Record<string, number>>;
  addCleanupJobs: (userId: string, tx: TTransaction) => Promise<void>;
};

export type AppModuleType<TTransaction> = {
  api: object;
  router: object;
  events: EventHandlersType<TTransaction>;
  outbox: OutboxHandlersType;
  sweep: SweepStepType[];
  /** By the kind of object a file is attached to, such as `lesson`. */
  fileAccess: Record<string, AccessCheckType>;
  /** By the prefix of the channel, such as `chat` for `chat:<id>`. */
  channels: Record<string, AccessCheckType>;
  deletion: DeletionStepType<TTransaction>[];
};
