import type { KindFilterType } from "#src/module/outbox/application/port/outbox.port";
import { UnknownJobKindError } from "#src/module/outbox/domain/outbox.error";
import { SWEEP_KIND } from "#src/module/outbox/domain/outbox.policy";
import type { ModuleJobsType, OutboxHandlerType, SweepStepType } from "#src/shared/outbox/outbox.port";
import { JobTask } from "#src/shared/service/job/job.port";

export type OutboxTaskType = typeof JobTask.Outbox | typeof JobTask.LongOutbox;

export class JobRegistry {
  readonly steps: SweepStepType[] = [];
  private readonly handlers = new Map<string, OutboxHandlerType>();

  register(modules: ModuleJobsType[]): void {
    for (const { outbox = {}, sweep = [] } of modules) {
      this.steps.push(...sweep);
      for (const [kind, handler] of Object.entries(outbox)) {
        if (kind === SWEEP_KIND || this.handlers.has(kind)) {
          throw new Error(`The outbox kind "${kind}" is already taken`);
        }
        this.handlers.set(kind, handler);
      }
    }
  }

  getHandler(kind: string): OutboxHandlerType {
    const handler = this.handlers.get(kind);
    if (!handler) {
      throw new UnknownJobKindError(kind);
    }
    return handler;
  }

  getTask(kind: string): OutboxTaskType {
    return this.getHandler(kind).isLong ? JobTask.LongOutbox : JobTask.Outbox;
  }

  getKinds(task: OutboxTaskType): KindFilterType {
    const longKinds = [...this.handlers].filter(([, { isLong }]) => isLong).map(([kind]) => kind);
    return task === JobTask.LongOutbox ? { only: longKinds } : { except: [...longKinds, SWEEP_KIND] };
  }
}
