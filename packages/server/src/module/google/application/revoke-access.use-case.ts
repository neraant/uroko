import type { GoogleConnectionRepositoryType, RevokeDataType } from "#src/module/google/application/port/google.port";
import type { GooglePortType } from "#src/shared/service/google/google.port";

export class RevokeAccessUseCase {
  constructor(
    private readonly connections: GoogleConnectionRepositoryType,
    private readonly google: GooglePortType,
  ) {}

  async execute({ userId, email, grantId }: RevokeDataType): Promise<void> {
    // Google takes back every grant of the person at once, so a late retry would break a new connection.
    const current = await this.connections.find(userId);
    if (current?.email === email) {
      return;
    }
    const refreshToken = this.connections.readRefreshToken(userId, grantId);
    if (refreshToken !== null) {
      await this.google.revoke(refreshToken);
    }
  }
}
