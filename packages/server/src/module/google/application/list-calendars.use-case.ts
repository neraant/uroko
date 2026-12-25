import type { GoogleCalendarDtoType } from "@workspace/contract/google/google.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GoogleAccess } from "#src/module/google/application/google-access";
import type { GoogleConnectionRepositoryType } from "#src/module/google/application/port/google.port";
import type { GoogleConnectionType } from "#src/module/google/domain/google-connection.entity";
import { GoogleErrors } from "#src/module/google/domain/google.error";
import { GoogleAccessLostError, type GooglePortType } from "#src/shared/service/google/google.port";

type ListCalendarsDepsType = {
  connections: GoogleConnectionRepositoryType;
  access: GoogleAccess;
  google: GooglePortType;
};

export class ListCalendarsUseCase {
  constructor(private readonly deps: ListCalendarsDepsType) {}

  async execute({ workspace }: ScopeType): Promise<GoogleCalendarDtoType[]> {
    const connection = await this.deps.connections.find(workspace.userId);
    if (!connection) {
      throw GoogleErrors.notConnected();
    }
    return this.listFor(connection);
  }

  async listFor(connection: GoogleConnectionType): Promise<GoogleCalendarDtoType[]> {
    const { access, google } = this.deps;
    try {
      return await access.run(connection, (accessToken) => google.listWritableCalendars(accessToken));
    } catch (err) {
      throw err instanceof GoogleAccessLostError ? GoogleErrors.reconnectNeeded() : err;
    }
  }
}
