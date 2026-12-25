import type { GoogleAccess } from "#src/module/google/application/google-access";
import {
  type GoogleConnectionRepositoryType,
  type GoogleEventRepositoryType,
  GoogleJobKind,
  type GoogleModulesPortType,
  type GoogleTransactionType,
} from "#src/module/google/application/port/google.port";
import { LessonSyncResult, type SyncLessonUseCase } from "#src/module/google/application/sync-lesson.use-case";
import { isSyncing, type SyncingConnectionType } from "#src/module/google/domain/google-connection.entity";
import {
  GoogleAccessLostError,
  GoogleCalendarUnavailableError,
  type GooglePortType,
} from "#src/shared/service/google/google.port";

const RUN_MS = 120_000;
const ORPHANS_PER_RUN = 50;

type SyncAllDepsType = {
  connections: GoogleConnectionRepositoryType;
  events: GoogleEventRepositoryType;
  access: GoogleAccess;
  google: GooglePortType;
  syncLesson: SyncLessonUseCase;
  transaction: GoogleTransactionType;
  getModules: () => GoogleModulesPortType;
  clock: () => Date;
};

type SyncAllDataType = { tutorId: string; skippedLessonIds: string[] };

export class SyncAllUseCase {
  constructor(private readonly deps: SyncAllDepsType) {}

  async execute({ tutorId, skippedLessonIds }: SyncAllDataType): Promise<void> {
    const connection = await this.deps.connections.find(tutorId);
    if (!connection || !isSyncing(connection)) {
      return;
    }
    const deadline = this.deps.clock().getTime() + RUN_MS;
    const hasTime = () => this.deps.clock().getTime() < deadline;
    const pending = await this.listPending(tutorId, skippedLessonIds);
    const failedLessonIds: string[] = [];
    let processedCount = 0;

    for (const lessonId of pending) {
      if (!hasTime()) {
        break;
      }
      const result = await this.deps.syncLesson.execute(lessonId).catch(() => LessonSyncResult.Failed);
      if (result === LessonSyncResult.CalendarUnusable) {
        return;
      }
      if (result === LessonSyncResult.Failed) {
        failedLessonIds.push(lessonId);
      }
      processedCount++;
    }

    const isFinished = processedCount === pending.length && (await this.deleteOrphans(connection, hasTime));
    await this.deps.transaction(async ({ outbox }) => {
      for (const lessonId of failedLessonIds) {
        await outbox.add({ kind: GoogleJobKind.SyncLesson, data: { lessonId } });
      }
      if (!isFinished) {
        const data = { tutorId, skippedLessonIds: [...skippedLessonIds, ...failedLessonIds] };
        await outbox.add({ kind: GoogleJobKind.SyncAll, data });
      }
    });
  }

  private async listPending(tutorId: string, skippedLessonIds: string[]): Promise<string[]> {
    const known = await this.deps.events.listLessons(tutorId);
    const synced = known.filter(({ isSynced }) => isSynced).map(({ lessonId }) => lessonId);
    const done = new Set([...synced, ...skippedLessonIds]);
    const upcoming = await this.deps.getModules().lessons.listNotEndedIds(tutorId);
    return [...new Set([...upcoming, ...known.map(({ lessonId }) => lessonId)])].filter((id) => !done.has(id));
  }

  private async deleteOrphans(connection: SyncingConnectionType, hasTime: () => boolean): Promise<boolean> {
    const { events, access, google } = this.deps;
    const orphans = await events.listWithoutLesson(connection.userId, ORPHANS_PER_RUN);
    for (const { id, calendarId, eventId } of orphans) {
      if (!hasTime()) {
        return false;
      }
      try {
        await access.run(connection, (accessToken) => google.deleteEvent({ accessToken, calendarId, eventId }));
      } catch (err) {
        if (err instanceof GoogleAccessLostError) {
          return true;
        }
        if (!(err instanceof GoogleCalendarUnavailableError)) {
          throw err;
        }
      }
      await events.delete(id);
    }
    return orphans.length < ORPHANS_PER_RUN;
  }
}
