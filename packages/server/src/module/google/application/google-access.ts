import { GoogleConnectionStatus } from "@workspace/contract/google/google.schema";
import type { GoogleConnectionRepositoryType } from "#src/module/google/application/port/google.port";
import type { GoogleConnectionType } from "#src/module/google/domain/google-connection.entity";
import { GoogleAccessLostError, type GooglePortType } from "#src/shared/service/google/google.port";

export class GoogleAccess {
  constructor(
    private readonly connections: GoogleConnectionRepositoryType,
    private readonly google: GooglePortType,
  ) {}

  async run<T>(connection: GoogleConnectionType, work: (accessToken: string) => Promise<T>): Promise<T> {
    if (connection.status === GoogleConnectionStatus.ReconnectNeeded) {
      throw new GoogleAccessLostError();
    }
    try {
      return await work(await this.getToken(connection));
    } catch (err) {
      if (err instanceof GoogleAccessLostError) {
        await this.connections.markReconnectNeeded(connection);
      }
      throw err;
    }
  }

  private async getToken(connection: GoogleConnectionType): Promise<string> {
    if (connection.access.expiresAt > new Date()) {
      return connection.access.accessToken;
    }
    const access = await this.google.refreshAccess(connection.refreshToken);
    await this.connections.saveAccess(connection, access);
    return access.accessToken;
  }
}
