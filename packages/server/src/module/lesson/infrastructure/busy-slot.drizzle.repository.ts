import type { BusySlotDtoType } from "@workspace/contract/lesson/busy-slot.schema";
import type { DbClientType } from "@workspace/database/client";
import { busySlotTable } from "@workspace/database/schema/lesson.schema";
import { and, asc, eq, gt, lt } from "drizzle-orm";
import type { BusySlotRepositoryType } from "#src/module/lesson/application/port/busy-slot.port";
import type { TimeRangeType } from "#src/module/lesson/application/port/lesson.port";

const isSlotOf = (tutorId: string, id: string) => and(eq(busySlotTable.id, id), eq(busySlotTable.tutorId, tutorId));

export class BusySlotDrizzleRepository implements BusySlotRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(tutorId: string, slot: BusySlotDtoType): Promise<void> {
    await this.db.insert(busySlotTable).values({ ...slot, tutorId });
  }

  async update(tutorId: string, { id, title, startsAt, endsAt }: BusySlotDtoType): Promise<boolean> {
    const updated = await this.db
      .update(busySlotTable)
      .set({ title, startsAt, endsAt })
      .where(isSlotOf(tutorId, id))
      .returning({ id: busySlotTable.id });
    return updated.length > 0;
  }

  async delete(tutorId: string, id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(busySlotTable)
      .where(isSlotOf(tutorId, id))
      .returning({ id: busySlotTable.id });
    return deleted.length > 0;
  }

  async listInRange(tutorId: string, range: TimeRangeType): Promise<BusySlotDtoType[]> {
    const { id, title, startsAt, endsAt } = busySlotTable;
    return this.db
      .select({ id, title, startsAt, endsAt })
      .from(busySlotTable)
      .where(and(eq(busySlotTable.tutorId, tutorId), lt(startsAt, range.endsAt), gt(endsAt, range.startsAt)))
      .orderBy(asc(startsAt), asc(id));
  }
}
