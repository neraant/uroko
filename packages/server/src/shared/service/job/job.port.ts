export const JobTask = { Outbox: "outbox", Sweep: "sweep" } as const;
export type JobTaskType = (typeof JobTask)[keyof typeof JobTask];

export type JobHandlersType = Record<JobTaskType, () => Promise<void>>;

export type JobPortType = {
  /** Runs the task soon, or not earlier than `at`. A lost wake-up is caught up by the next regular run. */
  wake: (task: JobTaskType, at?: Date) => Promise<void>;
};
