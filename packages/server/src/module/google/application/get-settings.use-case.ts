import { GoogleConnectionStatus, type GoogleSettingsDtoType } from "@workspace/contract/google/google.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GoogleAccess } from "#src/module/google/application/google-access";
import type { GoogleConnectionRepositoryType } from "#src/module/google/application/port/google.port";
import type { LoggerType } from "#src/shared/log/app.logger";
import { GoogleAccessLostError, type GooglePortType } from "#src/shared/service/google/google.port";

type GetSettingsDepsType = {
  connections: GoogleConnectionRepositoryType;
  access: GoogleAccess;
  google: GooglePortType;
  logger: LoggerType;
};

export class GetSettingsUseCase {
  constructor(private readonly deps: GetSettingsDepsType) {}

  async execute({ workspace }: ScopeType): Promise<GoogleSettingsDtoType> {
    const { connections, access, google, logger } = this.deps;
    const found = await connections.find(workspace.userId);
    if (!found) {
      return { connection: null, calendars: null };
    }

    const { email, status, calendarId } = found;
    try {
      const calendars = await access.run(found, (accessToken) => google.listWritableCalendars(accessToken));
      const isAvailable = calendars.some(({ id }) => id === calendarId);
      return { connection: { email, status, calendarId: isAvailable ? calendarId : null }, calendars };
    } catch (err) {
      if (err instanceof GoogleAccessLostError) {
        return { connection: { email, calendarId, status: GoogleConnectionStatus.ReconnectNeeded }, calendars: null };
      }
      logger.warn({ err }, "google calendars not listed");
      return { connection: { email, status, calendarId }, calendars: null };
    }
  }
}
