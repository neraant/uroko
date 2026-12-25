import type { ChooseGoogleCalendarInputType } from "@workspace/contract/google/google.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { ListCalendarsUseCase } from "#src/module/google/application/list-calendars.use-case";
import {
  type GoogleConnectionRepositoryType,
  GoogleJobKind,
  type GoogleTransactionType,
} from "#src/module/google/application/port/google.port";
import { GoogleErrors } from "#src/module/google/domain/google.error";

type ChooseCalendarDepsType = {
  connections: GoogleConnectionRepositoryType;
  listCalendars: ListCalendarsUseCase;
  transaction: GoogleTransactionType;
};

export class ChooseCalendarUseCase {
  constructor(private readonly deps: ChooseCalendarDepsType) {}

  async execute({ workspace }: ScopeType, { calendarId }: ChooseGoogleCalendarInputType): Promise<void> {
    const connection = await this.deps.connections.find(workspace.userId);
    if (!connection) {
      throw GoogleErrors.notConnected();
    }
    const calendars = await this.deps.listCalendars.listFor(connection);
    if (!calendars.some(({ id }) => id === calendarId)) {
      throw GoogleErrors.calendarNotFound();
    }

    await this.deps.transaction(async ({ connections, events, outbox }) => {
      if (!(await connections.setCalendar(connection, calendarId))) {
        throw GoogleErrors.notConnected();
      }
      await events.markAllUnsynced(workspace.userId);
      await outbox.add({ kind: GoogleJobKind.SyncAll, data: { tutorId: workspace.userId } });
    });
  }
}
