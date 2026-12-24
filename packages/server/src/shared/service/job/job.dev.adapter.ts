import type { LoggerType } from "#src/shared/log/app.logger";
import { type JobHandlersType, type JobPortType, JobTask, type JobTaskType } from "#src/shared/service/job/job.port";

const OUTBOX_INTERVAL_MS = 2_000;
const SWEEP_INTERVAL_MS = 30 * 60_000;

export type DevJobType = JobPortType & {
  /** Runs both tasks now and then on a timer. The returned function stops everything. */
  start: (handlers: JobHandlersType) => () => void;
};

export function createDevJob(logger: LoggerType): DevJobType {
  const timers = new Set<NodeJS.Timeout>();
  const active = new Set<JobTaskType>();
  const repeat = new Set<JobTaskType>();
  let handlers: JobHandlersType | undefined;

  async function run(task: JobTaskType): Promise<void> {
    if (active.has(task)) {
      repeat.add(task);
      return;
    }
    active.add(task);
    try {
      do {
        repeat.delete(task);
        await handlers?.[task]();
      } while (repeat.has(task));
    } catch (err) {
      logger.error({ err, task }, "job failed");
    } finally {
      active.delete(task);
    }
  }

  return {
    wake: (task, at) => {
      const timer = setTimeout(
        () => {
          timers.delete(timer);
          void run(task);
        },
        Math.max(0, (at?.getTime() ?? 0) - Date.now()),
      );
      timer.unref();
      timers.add(timer);
      return Promise.resolve();
    },
    start: (newHandlers) => {
      handlers = newHandlers;
      const intervals = [
        setInterval(() => void run(JobTask.Outbox), OUTBOX_INTERVAL_MS).unref(),
        setInterval(() => void run(JobTask.Sweep), SWEEP_INTERVAL_MS).unref(),
      ];
      void run(JobTask.Outbox);
      void run(JobTask.Sweep);

      return () => {
        handlers = undefined;
        intervals.forEach(clearInterval);
        timers.forEach(clearTimeout);
        timers.clear();
      };
    },
  };
}
