import type { ChooseGoogleCalendarInputType } from "@workspace/contract/google/google.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GoogleAccess } from "#src/module/google/application/google-access";
import {
  type GoogleConnectionRepositoryType,
  GoogleJobKind,
  type GoogleTransactionType,
} from "#src/module/google/application/port/google.port";
import { GoogleErrors } from "#src/module/google/domain/google.error";
import { GoogleAccessLostError, type GooglePortType } from "#src/shared/service/google/google.port";

type ChooseCalendarDepsType = {
  connections: GoogleConnectionRepositoryType;
  access: GoogleAccess;
  google: GooglePortType;
  transaction: GoogleTransactionType;
};

export class ChooseCalendarUseCase {
  constructor(private readonly deps: ChooseCalendarDepsType) {}

  async execute({ workspace }: ScopeType, { calendarId }: ChooseGoogleCalendarInputType): Promise<void> {
    const { access, google, transaction } = this.deps;
    const connection = await this.deps.connections.find(workspace.userId);
    if (!connection) {
      throw GoogleErrors.notConnected();
    }
    const calendars = await access
      .run(connection, (accessToken) => google.listWritableCalendars(accessToken))
      .catch((err: unknown) => {
        throw err instanceof GoogleAccessLostError ? GoogleErrors.reconnectNeeded() : err;
      });
    if (!calendars.some(({ id }) => id === calendarId)) {
      throw GoogleErrors.calendarNotFound();
    }

    await transaction(async ({ connections, events, outbox }) => {
      if (!(await connections.setCalendar(connection, calendarId))) {
        throw GoogleErrors.notConnected();
      }
      await events.markAllUnsynced(workspace.userId);
      await outbox.add({ kind: GoogleJobKind.SyncAll, data: { tutorId: workspace.userId } });
    });
  }
}
