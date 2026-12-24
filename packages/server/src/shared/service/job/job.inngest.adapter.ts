import { cron, Inngest } from "inngest";
import { serve } from "inngest/edge";
import type { LoggerType } from "#src/shared/log/app.logger";
import { type JobHandlersType, type JobPortType, JobTask, type JobTaskType } from "#src/shared/service/job/job.port";

const SERVE_PATH = "/api/inngest";
const SWEEP_SCHEDULE = "*/30 * * * *";
const WAKE_TIMEOUT_MS = 5_000;

const CLOCK_MARGIN_MS = 1_000;
const MAX_CLOCK_SKEW_MS = 60_000;

// The free plan of Inngest runs 5 at a time in total: https://www.inngest.com/pricing
const CONCURRENCY: Record<JobTaskType, number> = {
  [JobTask.Outbox]: 2,
  [JobTask.LongOutbox]: 2,
  [JobTask.Sweep]: 1,
};

type InngestJobConfigType = {
  eventKey: string;
  signingKey: string;
  baseUrl: string;
  logger: LoggerType;
};

const toEventName = (task: JobTaskType) => `uroko/${task}.due`;

export function createInngestJob({ eventKey, signingKey, baseUrl, logger }: InngestJobConfigType): JobPortType {
  const client = new Inngest({ id: "uroko", eventKey, signingKey, isDev: false, checkpointing: false, logger });
  let handle: ((request: Request) => Promise<Response>) | undefined;

  const createFunctions = (handlers: JobHandlersType) =>
    Object.values(JobTask).map((task) =>
      client.createFunction(
        {
          id: task,
          concurrency: CONCURRENCY[task],
          triggers: [{ event: toEventName(task) }, ...(task === JobTask.Sweep ? [cron(SWEEP_SCHEDULE)] : [])],
        },
        () => runTask(task, handlers[task]),
      ),
    );

  // Inngest stores the error it receives, and a database error contains the query with its parameters.
  async function runTask(task: JobTaskType, run: () => Promise<void>): Promise<void> {
    try {
      await run();
    } catch (err) {
      logger.error({ err, task }, "job failed");
      throw new Error(`Task ${task} failed`);
    }
  }

  return {
    wake: async (task, notBefore) => {
      const ts = notBefore && notBefore.getTime() + CLOCK_MARGIN_MS;
      // Inngest ignores a repeated ID, so planning the same moment again does not add a run.
      // A run that came too early plans the same moment again and must not be ignored, so a close one has no ID.
      const isClose = !notBefore || notBefore.getTime() - Date.now() < MAX_CLOCK_SKEW_MS;
      const event = { name: toEventName(task), data: {}, ...(ts && { ts }), ...(!isClose && { id: `${task}:${ts}` }) };
      await rejectAfter(WAKE_TIMEOUT_MS, client.send(event));
    },

    start: (handlers) => {
      handle = serve({
        client,
        functions: createFunctions(handlers),
        serveOrigin: new URL(baseUrl).origin,
        servePath: SERVE_PATH,
        // By default anyone can register the app again, and their query string stays in the address of every function.
        enableUnauthedSync: false,
      });
      return { stop: () => (handle = undefined) };
    },

    handleRequest: async (request) => (handle ? handle(request) : new Response("Not started", { status: 503 })),
  };
}

async function rejectAfter(ms: number, work: Promise<unknown>): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Inngest did not answer in ${ms} ms`)), ms);
  });
  await Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}
