import type { GoogleAccess } from "#src/module/google/application/google-access";
import type {
  GoogleConnectionRepositoryType,
  GoogleEventRepositoryType,
  GoogleModulesPortType,
} from "#src/module/google/application/port/google.port";
import type { SyncLessonUseCase } from "#src/module/google/application/sync-lesson.use-case";
import { isSyncing, type SyncingConnectionType } from "#src/module/google/domain/google-connection.entity";
import {
  GoogleAccessLostError,
  GoogleCalendarUnavailableError,
  type GooglePortType,
} from "#src/shared/service/google/google.port";

const ITEMS_PER_RUN = 50;

type SyncAllDepsType = {
  connections: GoogleConnectionRepositoryType;
  events: GoogleEventRepositoryType;
  access: GoogleAccess;
  google: GooglePortType;
  syncLesson: SyncLessonUseCase;
  getModules: () => GoogleModulesPortType;
};

export class SyncAllUseCase {
  constructor(private readonly deps: SyncAllDepsType) {}

  /** Returns true when there is more to do. */
  async execute(tutorId: string): Promise<boolean> {
    const connection = await this.deps.connections.find(tutorId);
    if (!connection || !isSyncing(connection)) {
      return false;
    }
    const pending = await this.listPending(tutorId);
    const failures: unknown[] = [];
    for (const lessonId of pending.slice(0, ITEMS_PER_RUN)) {
      try {
        if (!(await this.deps.syncLesson.execute(lessonId))) {
          return false;
        }
      } catch (err) {
        failures.push(err);
      }
    }
    if (failures.length > 0) {
      throw failures[0];
    }
    return (await this.deleteOrphans(connection)) || pending.length > ITEMS_PER_RUN;
  }

  private async listPending(tutorId: string): Promise<string[]> {
    const known = await this.deps.events.listLessons(tutorId);
    const synced = new Set(known.filter(({ isSynced }) => isSynced).map(({ lessonId }) => lessonId));
    const upcoming = await this.deps.getModules().lessons.listUpcomingIds(tutorId);
    return [...new Set([...upcoming, ...known.map(({ lessonId }) => lessonId)])].filter((id) => !synced.has(id));
  }

  private async deleteOrphans(connection: SyncingConnectionType): Promise<boolean> {
    const { events, access, google } = this.deps;
    const orphans = await events.listWithoutLesson(connection.userId, ITEMS_PER_RUN);
    for (const { id, calendarId, eventId } of orphans) {
      try {
        await access.run(connection, (accessToken) => google.deleteEvent({ accessToken, calendarId, eventId }));
      } catch (err) {
        if (err instanceof GoogleAccessLostError) {
          return false;
        }
        if (!(err instanceof GoogleCalendarUnavailableError)) {
          throw err;
        }
      }
      await events.delete(id);
    }
    return orphans.length === ITEMS_PER_RUN;
  }
}
