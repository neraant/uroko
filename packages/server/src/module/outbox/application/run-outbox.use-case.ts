import type { JobRegistry, OutboxTaskType } from "#src/module/outbox/application/job.registry";
import type { ClaimedJobType, OutboxRepositoryType } from "#src/module/outbox/application/port/outbox.port";
import type { WakeUpPlanner } from "#src/module/outbox/application/wake-up.planner";
import {
  addMs,
  describeError,
  getRetryDelayMs,
  FAILURE_REPORT_DELAY_MS,
  MAX_ATTEMPTS,
  MAX_FAILURE_REPORTS,
} from "#src/module/outbox/domain/outbox.policy";
import type { LoggerType } from "#src/shared/log/app.logger";
import { JobTask, MAX_RUN_MS } from "#src/shared/service/job/job.port";

const DEAD_PROCESS_MARGIN_MS = 60_000;
const CLAIM_MS = MAX_RUN_MS + DEAD_PROCESS_MARGIN_MS;

const TAKE_JOBS_FOR_MS: Record<OutboxTaskType, number> = { [JobTask.Outbox]: 60_000, [JobTask.LongOutbox]: 0 };

type RunOutboxDepsType = {
  outbox: OutboxRepositoryType;
  registry: JobRegistry;
  planner: WakeUpPlanner;
  logger: LoggerType;
  clock: () => Date;
};

export class RunOutboxUseCase {
  constructor(private readonly deps: RunOutboxDepsType) {}

  async execute(task: OutboxTaskType): Promise<void> {
    const { outbox, registry, planner, clock } = this.deps;
    const claimUntil = addMs(clock(), TAKE_JOBS_FOR_MS[task]);

    do {
      const now = clock();
      const job = await outbox.claim(registry.getKinds(task), now, addMs(now, CLAIM_MS));
      if (!job) {
        break;
      }
      await this.process(job);
    } while (clock() < claimUntil);

    await planner.wakeForNextJob(task);
  }

  private async process(job: ClaimedJobType): Promise<void> {
    const { outbox, registry, clock } = this.deps;
    if (job.attempts > MAX_ATTEMPTS) {
      return this.giveUp(job, job.lastError ?? "The process stopped during the last attempt");
    }

    let result;
    try {
      result = await registry.getHandler(job.kind).run({ id: job.id, data: job.data });
    } catch (err) {
      return this.handleFailure(job, err);
    }
    await outbox.release(job, result ? { runAt: result.continueAt, attempts: 0 } : { completedAt: clock() });
  }

  private async handleFailure(job: ClaimedJobType, err: unknown): Promise<void> {
    const { id, kind, attempts } = job;
    if (attempts === MAX_ATTEMPTS) {
      this.deps.logger.error({ err, id, kind }, "outbox job failed for good");
      return this.giveUp(job, describeError(err));
    }
    this.deps.logger.warn({ err, id, kind, attempts }, "outbox job failed, it will be repeated");
    const runAt = addMs(this.deps.clock(), getRetryDelayMs(attempts));
    await this.deps.outbox.release(job, { runAt, lastError: describeError(err) });
  }

  private async giveUp(job: ClaimedJobType, lastError: string): Promise<void> {
    const { outbox, registry, logger, clock } = this.deps;
    const { id, kind, data, attempts } = job;
    try {
      await registry.getHandler(kind).onFailed?.({ id, data });
    } catch (err) {
      logger.error({ err, id, kind }, "outbox job could not report its failure");
      if (attempts < MAX_ATTEMPTS + MAX_FAILURE_REPORTS - 1) {
        return outbox.release(job, { runAt: addMs(clock(), FAILURE_REPORT_DELAY_MS), lastError });
      }
    }
    await outbox.release(job, { failedAt: clock(), lastError });
  }
}
