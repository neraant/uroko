export type KindFilterType = { only: string[] } | { except: string[] };

export type ClaimedJobType = {
  id: string;
  kind: string;
  data: unknown;
  attempts: number;
  lastError: string | null;
  lockedUntil: Date;
};

export type JobResultType =
  | { completedAt: Date }
  | { failedAt: Date; lastError: string }
  | { runAt: Date; lastError: string }
  | { runAt: Date; attempts: 0 };

export type OutboxRepositoryType = {
  insert(job: { kind: string; data: object; runAt: Date; uniqueKey?: string }): Promise<boolean>;
  claim(kinds: KindFilterType, now: Date, lockedUntil: Date): Promise<ClaimedJobType | null>;
  release(job: ClaimedJobType, result: JobResultType): Promise<void>;
  findNextDue(kinds: KindFilterType, until: Date): Promise<Date | null>;
  findWakeUp(after: Date, until: Date): Promise<Date | null>;
  completeWakeUps(now: Date): Promise<void>;
  deleteFinishedBefore(date: Date): Promise<void>;
};
