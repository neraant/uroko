import type { JobRegistry } from "#src/module/outbox/application/job.registry";
import type { OutboxRepositoryType } from "#src/module/outbox/application/port/outbox.port";
import type { WakeUpPlanner } from "#src/module/outbox/application/wake-up.planner";
import { addMs } from "#src/module/outbox/domain/outbox.policy";
import type { LoggerType } from "#src/shared/log/app.logger";
import { JobTask } from "#src/shared/service/job/job.port";

const KEEP_FINISHED_MS = 30 * 24 * 60 * 60_000;

type RunSweepDepsType = {
  outbox: OutboxRepositoryType;
  registry: JobRegistry;
  planner: WakeUpPlanner;
  logger: LoggerType;
  clock: () => Date;
};

export class RunSweepUseCase {
  constructor(private readonly deps: RunSweepDepsType) {}

  async execute(): Promise<void> {
    const { outbox, registry, planner, logger, clock } = this.deps;
    const now = clock();
    await outbox.completeWakeUps(now);

    for (const step of registry.steps) {
      try {
        await step.run(now);
      } catch (err) {
        logger.error({ err, step: step.name }, "sweep step failed");
      }
    }

    await planner.addSweepWakeUp(now);
    await planner.wakeForNextSweep();
    await planner.wakeForNextJob(JobTask.Outbox);
    await planner.wakeForNextJob(JobTask.LongOutbox);
    await outbox.deleteFinishedBefore(addMs(now, -KEEP_FINISHED_MS));
  }
}
