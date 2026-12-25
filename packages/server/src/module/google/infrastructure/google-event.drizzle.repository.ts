import type { DbClientType } from "@workspace/database/client";
import { googleEventTable } from "@workspace/database/schema/google.schema";
import { and, eq, isNotNull, isNull, notInArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import type {
  GoogleEventRepositoryType,
  GoogleEventRowType,
  NewGoogleEventType,
} from "#src/module/google/application/port/google.port";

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

  async findByLesson(lessonId: string): Promise<GoogleEventRowType | null> {
    const { id, calendarId, eventId } = googleEventTable;
    const [row] = await this.db
      .select({ id, calendarId, eventId })
      .from(googleEventTable)
      .where(eq(googleEventTable.lessonId, lessonId));
    return row ?? null;
  }

  async listLessons(tutorId: string): Promise<{ lessonId: string; isSynced: boolean }[]> {
    const { lessonId, syncedAt } = googleEventTable;
    const rows = await this.db
      .select({ lessonId, syncedAt })
      .from(googleEventTable)
      .where(and(eq(googleEventTable.tutorId, tutorId), isNotNull(lessonId)));
    return rows.flatMap((row) => (row.lessonId ? [{ lessonId: row.lessonId, isSynced: row.syncedAt !== null }] : []));
  }

  async put({ calendarId, eventId, ...event }: NewGoogleEventType): Promise<void> {
    await this.db
      .insert(googleEventTable)
      .values({ id: randomUUID(), ...event, calendarId, eventId })
      .onConflictDoUpdate({ target: googleEventTable.lessonId, set: { calendarId, eventId, syncedAt: null } });
  }

  async markSynced(lessonId: string, calendarId: string): Promise<void> {
    await this.db
      .update(googleEventTable)
      .set({ syncedAt: new Date() })
      .where(and(eq(googleEventTable.lessonId, lessonId), eq(googleEventTable.calendarId, calendarId)));
  }

  async deleteByLesson(lessonId: string): Promise<void> {
    await this.db.delete(googleEventTable).where(eq(googleEventTable.lessonId, lessonId));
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
