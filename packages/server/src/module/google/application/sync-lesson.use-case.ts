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

  /** Returns false when the tutor's calendar cannot be used, so there is no point in syncing other lessons. */
  async execute(lessonId: string): Promise<boolean> {
    let state = await this.load(lessonId);
    while (state) {
      try {
        await this.write(state);
      } catch (err) {
        if (err instanceof GoogleAccessLostError) {
          return false;
        }
        if (err instanceof GoogleCalendarUnavailableError) {
          await this.deps.connections.clearCalendar(state.connection);
          return false;
        }
        throw err;
      }

      // Another job may have written a newer state before ours, so whoever writes last checks what is current.
      const current = await this.load(lessonId);
      const usedCalendarId = state.connection.calendarId;
      if (current && current.connection.calendarId !== usedCalendarId) {
        await this.deleteEvent(current.connection, usedCalendarId, lessonId);
      } else if (!current || isSameLesson(current.lesson, state.lesson)) {
        return true;
      }
      state = current;
    }
    return true;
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
