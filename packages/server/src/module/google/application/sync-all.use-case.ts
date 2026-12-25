import type { GoogleAccess } from "#src/module/google/application/google-access";
import type {
  GoogleConnectionRepositoryType,
  GoogleEventRepositoryType,
} from "#src/module/google/application/port/google.port";
import {
  GoogleAccessLostError,
  GoogleCalendarUnavailableError,
  type GooglePortType,
} from "#src/shared/service/google/google.port";

const EVENTS_PER_RUN = 50;

type SyncAllDepsType = {
  connections: GoogleConnectionRepositoryType;
  events: GoogleEventRepositoryType;
  access: GoogleAccess;
  google: GooglePortType;
};

export class SyncAllUseCase {
  constructor(private readonly deps: SyncAllDepsType) {}

  /** Returns true when there is more to do. */
  async execute(tutorId: string): Promise<boolean> {
    const { connections, events, access, google } = this.deps;
    const connection = await connections.find(tutorId);
    if (!connection) {
      return false;
    }
    try {
      const orphans = await events.listWithoutLesson(tutorId, EVENTS_PER_RUN);
      for (const { id, calendarId, eventId } of orphans) {
        await access
          .run(connection, (accessToken) => google.deleteEvent({ accessToken, calendarId, eventId }))
          .catch(ignoreUnavailableCalendar);
        await events.delete(id);
      }
      return orphans.length === EVENTS_PER_RUN;
    } catch (err) {
      if (err instanceof GoogleAccessLostError) {
        return false;
      }
      throw err;
    }
  }
}

function ignoreUnavailableCalendar(err: unknown): void {
  if (!(err instanceof GoogleCalendarUnavailableError)) {
    throw err;
  }
}
