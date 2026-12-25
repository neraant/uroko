import type { JobRegistry, OutboxTaskType } from "#src/module/outbox/application/job.registry";
import type { OutboxRepositoryType } from "#src/module/outbox/application/port/outbox.port";
import { addMs, SWEEP_INTERVAL_MS, SWEEP_KIND, toWakeUpMinute } from "#src/module/outbox/domain/outbox.policy";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { SweepStepType } from "#src/shared/outbox/outbox.port";
import { type JobPortType, JobTask, type JobTaskType } from "#src/shared/service/job/job.port";

type WakeUpPlannerDepsType = {
  outbox: OutboxRepositoryType;
  registry: JobRegistry;
  job: Pick<JobPortType, "wake">;
  logger: LoggerType;
  clock: () => Date;
};

export class WakeUpPlanner {
  constructor(private readonly deps: WakeUpPlannerDepsType) {}

  async wakeIfSoon(task: JobTaskType, runAt: Date): Promise<void> {
    const now = this.deps.clock();
    if (runAt > addMs(now, SWEEP_INTERVAL_MS)) {
      return;
    }
    try {
      await this.deps.job.wake(task, runAt > now ? runAt : undefined);
    } catch (err) {
      this.deps.logger.error({ err, task }, "wake-up failed");
    }
  }

  async wakeForNextJob(task: OutboxTaskType): Promise<void> {
    const { outbox, registry, clock } = this.deps;
    const next = await outbox.findNextDue(registry.getKinds(task), addMs(clock(), SWEEP_INTERVAL_MS));
    if (next) {
      await this.wakeIfSoon(task, next);
    }
  }

  async addSweepWakeUp(after: Date): Promise<Date | null> {
    const { outbox, registry, clock } = this.deps;
    const now = clock();
    const until = addMs(now, SWEEP_INTERVAL_MS);
    const dueTimes = await Promise.all(registry.steps.map((step) => this.findNextDue(step, after, until)));
    const [earliest] = dueTimes.filter((due) => due !== null).sort((a, b) => a.getTime() - b.getTime());
    if (!earliest) {
      return null;
    }

    const runAt = toWakeUpMinute(earliest, now);
    if (await outbox.findWakeUp(now, runAt)) {
      return null;
    }
    const uniqueKey = `${SWEEP_KIND}:${runAt.toISOString()}`;
    const isAdded = await outbox.insert({ kind: SWEEP_KIND, data: {}, runAt, uniqueKey });
    return isAdded ? runAt : null;
  }

  async wakeForNextSweep(): Promise<void> {
    const now = this.deps.clock();
    const next = await this.deps.outbox.findWakeUp(now, addMs(now, SWEEP_INTERVAL_MS));
    if (next) {
      await this.wakeIfSoon(JobTask.Sweep, next);
    }
  }

  private async findNextDue(step: SweepStepType, after: Date, until: Date): Promise<Date | null> {
    try {
      return (await step.nextDue?.(after, until)) ?? null;
    } catch (err) {
      this.deps.logger.error({ err, step: step.name }, "sweep step cannot tell what is due");
      return null;
    }
  }
}
