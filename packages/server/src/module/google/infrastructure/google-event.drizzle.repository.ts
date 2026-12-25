import type { DbClientType } from "@workspace/database/client";
import { googleEventTable } from "@workspace/database/schema/google.schema";
import { and, eq, isNull, notInArray } from "drizzle-orm";
import type { GoogleEventRepositoryType, GoogleEventRowType } from "#src/module/google/application/port/google.port";

export class GoogleEventDrizzleRepository implements GoogleEventRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async listWithoutLesson(tutorId: string, limit: number): Promise<GoogleEventRowType[]> {
    const { id, calendarId, eventId, lessonId } = googleEventTable;
    return this.db
      .select({ id, calendarId, eventId })
      .from(googleEventTable)
      .where(and(eq(googleEventTable.tutorId, tutorId), isNull(lessonId)))
      .orderBy(id)
      .limit(limit);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(googleEventTable).where(eq(googleEventTable.id, id));
  }

  async forgetOtherCalendars(tutorId: string, calendarIds: string[]): Promise<void> {
    await this.db
      .delete(googleEventTable)
      .where(and(eq(googleEventTable.tutorId, tutorId), notInArray(googleEventTable.calendarId, calendarIds)));
  }

  async markAllUnsynced(tutorId: string): Promise<void> {
    await this.db.update(googleEventTable).set({ syncedAt: null }).where(eq(googleEventTable.tutorId, tutorId));
  }
}
