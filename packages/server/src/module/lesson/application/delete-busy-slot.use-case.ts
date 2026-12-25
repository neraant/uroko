import type { DeleteBusySlotInputType } from "@workspace/contract/lesson/busy-slot.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BusySlotRepositoryType } from "#src/module/lesson/application/port/busy-slot.port";
import { BusySlotErrors } from "#src/module/lesson/domain/busy-slot.error";

export class DeleteBusySlotUseCase {
  constructor(private readonly busySlots: BusySlotRepositoryType) {}

  async execute({ workspace }: ScopeType, { id }: DeleteBusySlotInputType): Promise<void> {
    if (!(await this.busySlots.delete(workspace.userId, id))) {
      throw BusySlotErrors.notFound();
    }
  }
}
