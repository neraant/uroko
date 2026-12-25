import type { GoogleAccess } from "#src/module/google/application/google-access";
import type {
  GoogleConnectionRepositoryType,
  GoogleEventRepositoryType,
} from "#src/module/google/application/port/google.port";
import type { SyncedLessonQuery } from "#src/module/google/application/synced-lesson.query";
import { isSyncing, type SyncingConnectionType } from "#src/module/google/domain/google-connection.entity";
import { type SyncedLessonType, toEventId, toLessonEvent } from "#src/module/google/domain/lesson-event";
import {
  GoogleAccessLostError,
  GoogleCalendarUnavailableError,
  type GooglePortType,
} from "#src/shared/service/google/google.port";

export const LessonSyncResult = { Done: "done", CalendarUnusable: "calendar-unusable", Failed: "failed" } as const;
type LessonSyncResultType = (typeof LessonSyncResult)[keyof typeof LessonSyncResult];

type SyncLessonDepsType = {
  connections: GoogleConnectionRepositoryType;
  events: GoogleEventRepositoryType;
  lessons: SyncedLessonQuery;
  access: GoogleAccess;
  google: GooglePortType;
  baseUrl: string;
};

type SyncStateType = { lesson: SyncedLessonType; connection: SyncingConnectionType };

export class SyncLessonUseCase {
  constructor(private readonly deps: SyncLessonDepsType) {}

  async execute(lessonId: string): Promise<LessonSyncResultType> {
    let state = await this.load(lessonId);
    while (state) {
      try {
        await this.write(state);
      } catch (err) {
        if (err instanceof GoogleAccessLostError) {
          return LessonSyncResult.CalendarUnusable;
        }
        if (err instanceof GoogleCalendarUnavailableError) {
          await this.deps.connections.clearCalendar(state.connection);
          return LessonSyncResult.CalendarUnusable;
        }
        throw err;
      }

      state = await this.findStateNewerThan(state);
    }
    return LessonSyncResult.Done;
  }

  private async findStateNewerThan({ lesson, connection }: SyncStateType): Promise<SyncStateType | null> {
    const current = await this.load(lesson.id);
    if (current && current.connection.calendarId !== connection.calendarId) {
      await this.deleteEvent(current.connection, connection.calendarId, lesson.id);
      return current;
    }
    return current && !isSameLesson(current.lesson, lesson) ? current : null;
  }

  private async load(lessonId: string): Promise<SyncStateType | null> {
    const lesson = await this.deps.lessons.find(lessonId);
    const connection = lesson && (await this.deps.connections.find(lesson.tutorId));
    return connection && isSyncing(connection) ? { lesson, connection } : null;
  }

  private async write({ lesson, connection }: SyncStateType): Promise<void> {
    const { events, access, google, baseUrl } = this.deps;
    const { id: lessonId, tutorId, isCancelled } = lesson;
    const { calendarId } = connection;

    const saved = await events.findByLesson(lessonId);
    if (saved && saved.calendarId !== calendarId) {
      await this.deleteEvent(connection, saved.calendarId, lessonId);
    }
    if (isCancelled) {
      await access.run(connection, (accessToken) =>
        google.deleteEvent({ accessToken, calendarId, eventId: toEventId(lessonId) }),
      );
      await events.deleteByLesson(lessonId);
      return;
    }

    const event = toLessonEvent(lesson, baseUrl);
    if (saved?.calendarId !== calendarId) {
      await events.put({ tutorId, lessonId, calendarId, eventId: event.id });
    }
    await access.run(connection, (accessToken) => google.saveEvent({ accessToken, calendarId, event }));
    await events.markSynced(lessonId, calendarId);
  }

  private async deleteEvent(connection: SyncingConnectionType, calendarId: string, lessonId: string): Promise<void> {
    const { access, google } = this.deps;
    try {
      await access.run(connection, (accessToken) =>
        google.deleteEvent({ accessToken, calendarId, eventId: toEventId(lessonId) }),
      );
    } catch (err) {
      if (!(err instanceof GoogleCalendarUnavailableError)) {
        throw err;
      }
    }
  }
}

const isSameLesson = (left: SyncedLessonType, right: SyncedLessonType): boolean =>
  JSON.stringify(left) === JSON.stringify(right);
