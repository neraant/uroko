import { randomUUID } from "node:crypto";
import type { DbClientType } from "@workspace/database/client";
import { outboxTable } from "@workspace/database/schema/outbox.schema";
import { and, asc, eq, gt, inArray, isNull, lt, lte, notInArray, or, sql } from "drizzle-orm";
import type {
  ClaimedJobType,
  JobResultType,
  KindFilterType,
  OutboxRepositoryType,
} from "#src/module/outbox/application/port/outbox.port";
import { SWEEP_KIND } from "#src/module/outbox/domain/outbox.policy";

const { id, kind, data, attempts, runAt, lockedUntil, completedAt, failedAt, lastError } = outboxTable;

const isPending = and(isNull(completedAt), isNull(failedAt));
const isSweep = eq(kind, SWEEP_KIND);
const matchesKind = (kinds: KindFilterType) =>
  "only" in kinds ? inArray(kind, kinds.only) : notInArray(kind, kinds.except);

export class OutboxDrizzleRepository implements OutboxRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(job: { kind: string; data: object; runAt: Date; uniqueKey?: string }): Promise<boolean> {
    const inserted = await this.db
      .insert(outboxTable)
      .values({ id: randomUUID(), ...job })
      .onConflictDoNothing({ target: outboxTable.uniqueKey })
      .returning({ id });
    return inserted.length > 0;
  }

  async claim(kinds: KindFilterType, now: Date, claimedUntil: Date): Promise<ClaimedJobType | null> {
    const next = this.db
      .select({ id })
      .from(outboxTable)
      .where(and(isPending, matchesKind(kinds), lte(runAt, now), or(isNull(lockedUntil), lte(lockedUntil, now))))
      .orderBy(asc(runAt), asc(id))
      .limit(1)
      .for("update", { skipLocked: true });
    const [job] = await this.db
      .update(outboxTable)
      .set({ lockedUntil: claimedUntil, attempts: sql`${attempts} + 1` })
      .where(eq(id, next))
      .returning({ id, kind, data, attempts, lastError });
    return job ? { ...job, lockedUntil: claimedUntil } : null;
  }

  async release(job: ClaimedJobType, result: JobResultType): Promise<void> {
    const isFinished = "completedAt" in result || "failedAt" in result;
    await this.db
      .update(outboxTable)
      .set({ ...result, lockedUntil: null, ...(isFinished && { data: {} }) })
      .where(and(eq(id, job.id), eq(lockedUntil, job.lockedUntil), isPending));
  }

  async findNextDue(kinds: KindFilterType, until: Date): Promise<Date | null> {
    const dueAt = sql`greatest(${runAt}, ${lockedUntil})`.mapWith(runAt);
    const [next] = await this.db
      .select({ dueAt })
      .from(outboxTable)
      .where(and(isPending, matchesKind(kinds), lte(dueAt, until)))
      .orderBy(asc(dueAt))
      .limit(1);
    return next?.dueAt ?? null;
  }

  async findWakeUp(after: Date, until: Date): Promise<Date | null> {
    const [wakeUp] = await this.db
      .select({ runAt })
      .from(outboxTable)
      .where(and(isPending, isSweep, gt(runAt, after), lte(runAt, until)))
      .orderBy(asc(runAt))
      .limit(1);
    return wakeUp?.runAt ?? null;
  }

  async completeWakeUps(now: Date): Promise<void> {
    await this.db
      .update(outboxTable)
      .set({ completedAt: now })
      .where(and(isPending, isSweep, lte(runAt, now)));
  }

  async deleteFinishedBefore(date: Date): Promise<void> {
    await this.db.delete(outboxTable).where(or(lt(completedAt, date), lt(failedAt, date)));
  }
}
