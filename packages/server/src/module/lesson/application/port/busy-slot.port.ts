import type { BusySlotDtoType } from "@workspace/contract/lesson/busy-slot.schema";
import type { TimeRangeType } from "#src/module/lesson/application/port/lesson.port";

export type BusySlotRepositoryType = {
  insert(tutorId: string, slot: BusySlotDtoType): Promise<void>;
  /** `false` if the tutor has no such slot. */
  update(tutorId: string, slot: BusySlotDtoType): Promise<boolean>;
  /** `false` if the tutor has no such slot. */
  delete(tutorId: string, id: string): Promise<boolean>;
  listInRange(tutorId: string, range: TimeRangeType): Promise<BusySlotDtoType[]>;
};
