import { type DatabaseType, type DbClientType, runAfterCommit } from "@workspace/database/client";
import { JobRegistry } from "#src/module/outbox/application/job.registry";
import { RunOutboxUseCase } from "#src/module/outbox/application/run-outbox.use-case";
import { RunSweepUseCase } from "#src/module/outbox/application/run-sweep.use-case";
import { WakeUpPlanner } from "#src/module/outbox/application/wake-up.planner";
import { addMs } from "#src/module/outbox/domain/outbox.policy";
import { OutboxDrizzleRepository } from "#src/module/outbox/infrastructure/outbox.drizzle.repository";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { ModuleJobsType, OutboxPortType } from "#src/shared/outbox/outbox.port";
import { type JobHandlersType, type JobPortType, JobTask } from "#src/shared/service/job/job.port";

const COMMIT_LOOKBACK_MS = 60_000;

type OutboxModuleDepsType = {
  db: DatabaseType;
  logger: LoggerType;
  job: Pick<JobPortType, "wake">;
  clock?: () => Date;
};

export function createOutboxModule({ db, logger, job, clock = () => new Date() }: OutboxModuleDepsType) {
  const outbox = new OutboxDrizzleRepository(db);
  const registry = new JobRegistry();
  const planner = new WakeUpPlanner({ outbox, registry, job, logger, clock });
  const runOutbox = new RunOutboxUseCase({ outbox, registry, planner, logger, clock });
  const runSweep = new RunSweepUseCase({ outbox, registry, planner, logger, clock });

  const rescheduleSweep = async (): Promise<void> => {
    try {
      const runAt = await planner.addSweepWakeUp(addMs(clock(), -COMMIT_LOOKBACK_MS));
      if (runAt) {
        await planner.wakeIfSoon(JobTask.Sweep, runAt);
      }
    } catch (err) {
      logger.error({ err }, "sweep not rescheduled");
    }
  };

  return {
    api: {
      bindTo: (client: DbClientType): OutboxPortType => ({
        add: async ({ runAt = clock(), ...newJob }) => {
          const task = registry.getTask(newJob.kind);
          if (await new OutboxDrizzleRepository(client).insert({ ...newJob, runAt })) {
            const key = `${task}:${runAt > clock() ? runAt.getTime() : "now"}`;
            await runAfterCommit(client, key, () => planner.wakeIfSoon(task, runAt));
          }
        },
        rescheduleSweep: () => runAfterCommit(client, JobTask.Sweep, rescheduleSweep),
      }),
    },
    register: (modules: ModuleJobsType[]) => registry.register(modules),
    jobs: {
      outbox: () => runOutbox.execute(JobTask.Outbox),
      longOutbox: () => runOutbox.execute(JobTask.LongOutbox),
      sweep: () => runSweep.execute(),
    } satisfies JobHandlersType,
  };
}
