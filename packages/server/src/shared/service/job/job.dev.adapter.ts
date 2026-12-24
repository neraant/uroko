import type { LoggerType } from "#src/shared/log/app.logger";
import { type JobHandlersType, type JobPortType, JobTask, type JobTaskType } from "#src/shared/service/job/job.port";

const OUTBOX_INTERVAL_MS = 2_000;
const SWEEP_INTERVAL_MS = 30 * 60_000;

export type DevJobType = JobPortType & {
  start: (handlers: JobHandlersType) => { stop: () => void };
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
    do {
      repeat.delete(task);
      try {
        await handlers?.[task]();
      } catch (err) {
        logger.error({ err, task }, "job failed");
      }
    } while (repeat.has(task));
    active.delete(task);
  }

  return {
    wake: (task, notBefore) => {
      const timer = setTimeout(
        () => {
          timers.delete(timer);
          void run(task);
        },
        Math.max(0, (notBefore?.getTime() ?? 0) - Date.now()),
      );
      timer.unref();
      timers.add(timer);
      return Promise.resolve();
    },
    start: (newHandlers) => {
      handlers = newHandlers;
      const intervals = [
        setInterval(() => void run(JobTask.Outbox), OUTBOX_INTERVAL_MS).unref(),
        setInterval(() => void run(JobTask.LongOutbox), OUTBOX_INTERVAL_MS).unref(),
        setInterval(() => void run(JobTask.Sweep), SWEEP_INTERVAL_MS).unref(),
      ];
      Object.values(JobTask).forEach((task) => void run(task));

      return {
        stop: () => {
          handlers = undefined;
          intervals.forEach(clearInterval);
          timers.forEach(clearTimeout);
          timers.clear();
        },
      };
    },
  };
}
