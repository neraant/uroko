export const JobTask = { Outbox: "outbox", LongOutbox: "longOutbox", Sweep: "sweep" } as const;
export type JobTaskType = (typeof JobTask)[keyof typeof JobTask];

export type JobHandlersType = Record<JobTaskType, () => Promise<void>>;

export type JobPortType = {
  wake: (task: JobTaskType, notBefore?: Date) => Promise<void>;
};
