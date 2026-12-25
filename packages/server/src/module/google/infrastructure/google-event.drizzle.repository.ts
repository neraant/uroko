import type { DbClientType } from "@workspace/database/client";
import { googleEventTable } from "@workspace/database/schema/google.schema";
import { and, eq, notInArray } from "drizzle-orm";
import type { GoogleEventRepositoryType } from "#src/module/google/application/port/google.port";

export class GoogleEventDrizzleRepository implements GoogleEventRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async forgetOtherCalendars(tutorId: string, calendarIds: string[]): Promise<void> {
    await this.db
      .delete(googleEventTable)
      .where(and(eq(googleEventTable.tutorId, tutorId), notInArray(googleEventTable.calendarId, calendarIds)));
  }

  async markAllUnsynced(tutorId: string): Promise<void> {
    await this.db.update(googleEventTable).set({ syncedAt: null }).where(eq(googleEventTable.tutorId, tutorId));
  }
}
