export type NewOutboxJobType = {
  kind: string;
  data: object;
  runAt?: Date;
  uniqueKey?: string;
};

export type OutboxPortType = {
  add: (job: NewOutboxJobType) => Promise<void>;
  rescheduleSweep: () => Promise<void>;
};

export type OutboxJobType = { id: string; data: unknown };

export type OutboxHandlerType = {
  run: (job: OutboxJobType) => Promise<void | { continueAt: Date }>;
  onFailed?: (job: OutboxJobType) => Promise<void>;
  isLong?: boolean;
};

export type OutboxHandlersType = Record<string, OutboxHandlerType>;

export type SweepStepType = {
  name: string;
  run: (now: Date) => Promise<void>;
  nextDue?: (after: Date, until: Date) => Promise<Date | null>;
};

export type ModuleJobsType = { outbox?: OutboxHandlersType; sweep?: SweepStepType[] };
