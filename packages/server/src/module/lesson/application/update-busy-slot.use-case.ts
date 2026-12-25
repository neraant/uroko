import type { BusySlotDtoType, UpdateBusySlotInputType } from "@workspace/contract/lesson/busy-slot.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BusySlotRepositoryType } from "#src/module/lesson/application/port/busy-slot.port";
import { BusySlotErrors } from "#src/module/lesson/domain/busy-slot.error";

export class UpdateBusySlotUseCase {
  constructor(private readonly busySlots: BusySlotRepositoryType) {}

  async execute({ workspace }: ScopeType, slot: UpdateBusySlotInputType): Promise<BusySlotDtoType> {
    if (!(await this.busySlots.update(workspace.userId, slot))) {
      throw BusySlotErrors.notFound();
    }
    return slot;
  }
}
