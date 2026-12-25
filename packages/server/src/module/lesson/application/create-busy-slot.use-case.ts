import { randomUUID } from "node:crypto";
import type { BusySlotDtoType, CreateBusySlotInputType } from "@workspace/contract/lesson/busy-slot.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { BusySlotRepositoryType } from "#src/module/lesson/application/port/busy-slot.port";

export class CreateBusySlotUseCase {
  constructor(private readonly busySlots: BusySlotRepositoryType) {}

  async execute({ workspace }: ScopeType, input: CreateBusySlotInputType): Promise<BusySlotDtoType> {
    const slot = { id: randomUUID(), ...input };
    await this.busySlots.insert(workspace.userId, slot);
    return slot;
  }
}
