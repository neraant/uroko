export const JobTask = { Outbox: "outbox", LongOutbox: "longOutbox", Sweep: "sweep" } as const;
export type JobTaskType = (typeof JobTask)[keyof typeof JobTask];

export type JobHandlersType = Record<JobTaskType, () => Promise<void>>;

/** The platform stops a run after this time. The same number is `maxDuration` in `api/inngest/route.ts`. */
export const MAX_RUN_MS = 300_000;

export type JobPortType = {
  wake: (task: JobTaskType, notBefore?: Date) => Promise<void>;
  start: (handlers: JobHandlersType) => { stop: () => void };
  handleRequest: (request: Request) => Promise<Response>;
};
