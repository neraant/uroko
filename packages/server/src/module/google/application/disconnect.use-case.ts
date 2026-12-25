import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GoogleConnectionRepositoryType } from "#src/module/google/application/port/google.port";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { GooglePortType } from "#src/shared/service/google/google.port";

type DisconnectDepsType = {
  connections: GoogleConnectionRepositoryType;
  google: GooglePortType;
  logger: LoggerType;
};

export class DisconnectUseCase {
  constructor(private readonly deps: DisconnectDepsType) {}

  async execute({ workspace }: ScopeType): Promise<void> {
    const { connections, google, logger } = this.deps;
    const connection = await connections.find(workspace.userId);
    await connections.delete(workspace.userId);
    if (!connection?.refreshToken) {
      return;
    }
    try {
      await google.revoke(connection.refreshToken);
    } catch (err) {
      logger.warn({ err }, "google access not revoked, the tokens are deleted");
    }
  }
}
