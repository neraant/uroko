import { GoogleConnectionStatus } from "@workspace/contract/google/google.schema";
import type { DbClientType } from "@workspace/database/client";
import { googleConnectionTable } from "@workspace/database/schema/google.schema";
import { and, eq } from "drizzle-orm";
import type { GoogleConnectionRepositoryType } from "#src/module/google/application/port/google.port";
import type { GoogleConnectionType, NewGoogleConnectionType } from "#src/module/google/domain/google-connection.entity";
import type { SecretBoxType } from "#src/module/google/infrastructure/secret-box";
import type { GoogleAccessType } from "#src/shared/service/google/google.port";

const isSameGrant = ({ userId, grantId }: GoogleConnectionType) =>
  and(eq(googleConnectionTable.userId, userId), eq(googleConnectionTable.encryptedRefreshToken, grantId));

export class GoogleConnectionDrizzleRepository implements GoogleConnectionRepositoryType {
  constructor(
    private readonly db: DbClientType,
    private readonly box: SecretBoxType,
  ) {}

  async find(userId: string): Promise<GoogleConnectionType | null> {
    const [row] = await this.db.select().from(googleConnectionTable).where(eq(googleConnectionTable.userId, userId));
    if (!row) {
      return null;
    }
    const { email, calendarId, status, encryptedRefreshToken, encryptedAccessToken, accessTokenExpiresAt } = row;
    const refreshToken = this.box.open(encryptedRefreshToken, userId);
    const accessToken = this.box.open(encryptedAccessToken, userId);
    // The tokens cannot be read after `BETTER_AUTH_SECRET` has changed.
    const isReadable = refreshToken !== null && accessToken !== null;
    return {
      userId,
      email,
      calendarId,
      grantId: encryptedRefreshToken,
      refreshToken: refreshToken ?? "",
      access: { accessToken: accessToken ?? "", expiresAt: accessTokenExpiresAt },
      status: isReadable ? status : GoogleConnectionStatus.ReconnectNeeded,
    };
  }

  readRefreshToken(userId: string, grantId: string): string | null {
    return this.box.open(grantId, userId);
  }

  async save({ userId, email, refreshToken, access, calendarId }: NewGoogleConnectionType): Promise<void> {
    const values = {
      email,
      calendarId,
      encryptedRefreshToken: this.box.seal(refreshToken, userId),
      ...this.sealAccess(userId, access),
      status: GoogleConnectionStatus.Active,
    };
    await this.db
      .insert(googleConnectionTable)
      .values({ userId, ...values })
      .onConflictDoUpdate({ target: googleConnectionTable.userId, set: values });
  }

  async saveAccess(connection: GoogleConnectionType, access: GoogleAccessType): Promise<void> {
    await this.db
      .update(googleConnectionTable)
      .set(this.sealAccess(connection.userId, access))
      .where(isSameGrant(connection));
  }

  async markReconnectNeeded(connection: GoogleConnectionType): Promise<void> {
    await this.db
      .update(googleConnectionTable)
      .set({ status: GoogleConnectionStatus.ReconnectNeeded })
      .where(isSameGrant(connection));
  }

  async setCalendar(connection: GoogleConnectionType, calendarId: string): Promise<boolean> {
    const { rowCount } = await this.db.update(googleConnectionTable).set({ calendarId }).where(isSameGrant(connection));
    return rowCount === 1;
  }

  async clearCalendar(connection: GoogleConnectionType): Promise<void> {
    if (connection.calendarId !== null) {
      await this.db
        .update(googleConnectionTable)
        .set({ calendarId: null })
        .where(and(isSameGrant(connection), eq(googleConnectionTable.calendarId, connection.calendarId)));
    }
  }

  async delete(userId: string): Promise<void> {
    await this.db.delete(googleConnectionTable).where(eq(googleConnectionTable.userId, userId));
  }

  private sealAccess(userId: string, { accessToken, expiresAt }: GoogleAccessType) {
    return { encryptedAccessToken: this.box.seal(accessToken, userId), accessTokenExpiresAt: expiresAt };
  }
}
