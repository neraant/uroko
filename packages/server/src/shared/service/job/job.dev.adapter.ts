import type { LoggerType } from "#src/shared/log/app.logger";
import { type JobHandlersType, type JobPortType, JobTask, type JobTaskType } from "#src/shared/service/job/job.port";

const OUTBOX_INTERVAL_MS = 2_000;
const SWEEP_INTERVAL_MS = 30 * 60_000;

export function createDevJob(logger: LoggerType): JobPortType {
  const timers = new Map<string, NodeJS.Timeout>();
  const active = new Set<JobTaskType>();
  const repeat = new Set<JobTaskType>();
  let handlers: JobHandlersType | undefined;
  let intervals: NodeJS.Timeout[] = [];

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

  function stop(): void {
    handlers = undefined;
    intervals.forEach(clearInterval);
    timers.forEach(clearTimeout);
    timers.clear();
  }

  return {
    wake: (task, notBefore) => {
      const key = `${task}:${notBefore?.getTime() ?? "now"}`;
      if (!timers.has(key)) {
        const timer = setTimeout(
          () => {
            timers.delete(key);
            void run(task);
          },
          Math.max(0, (notBefore?.getTime() ?? 0) - Date.now()),
        );
        timers.set(key, timer.unref());
      }
      return Promise.resolve();
    },

    start: (newHandlers) => {
      stop();
      handlers = newHandlers;
      intervals = [
        setInterval(() => void run(JobTask.Outbox), OUTBOX_INTERVAL_MS).unref(),
        setInterval(() => void run(JobTask.LongOutbox), OUTBOX_INTERVAL_MS).unref(),
        setInterval(() => void run(JobTask.Sweep), SWEEP_INTERVAL_MS).unref(),
      ];
      Object.values(JobTask).forEach((task) => void run(task));
      return { stop };
    },

    handleRequest: () => Promise.resolve(new Response("Not found", { status: 404 })),
  };
}
