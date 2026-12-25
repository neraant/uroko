import type { ActorType } from "@workspace/contract/auth/auth.schema";
import { GoogleConnectResult, type GoogleConnectResultType } from "@workspace/contract/google/google.schema";
import {
  type ConnectStateType,
  GoogleJobKind,
  type GoogleTransactionType,
  toRevokeData,
} from "#src/module/google/application/port/google.port";
import { pickCalendar } from "#src/module/google/domain/google-connection.entity";
import type { LoggerType } from "#src/shared/log/app.logger";
import { GoogleCalendarNotGrantedError, type GooglePortType } from "#src/shared/service/google/google.port";

type FinishConnectDepsType = {
  transaction: GoogleTransactionType;
  google: GooglePortType;
  connectState: ConnectStateType;
  redirectUri: string;
  logger: LoggerType;
};

export class FinishConnectUseCase {
  constructor(private readonly deps: FinishConnectDepsType) {}

  async execute(
    actor: ActorType,
    answer: { state: string | null; code: string | null },
  ): Promise<GoogleConnectResultType> {
    // The state proves that this very person started connecting: nobody can attach their calendar to another account.
    if (this.deps.connectState.readUserId(answer.state ?? "") !== actor.userId) {
      return GoogleConnectResult.Failed;
    }
    if (!answer.code) {
      return GoogleConnectResult.Denied;
    }
    try {
      await this.connect(actor.userId, answer.code);
      return GoogleConnectResult.Connected;
    } catch (err) {
      if (err instanceof GoogleCalendarNotGrantedError) {
        return GoogleConnectResult.NotGranted;
      }
      this.deps.logger.error({ err }, "google calendar not connected");
      return GoogleConnectResult.Failed;
    }
  }

  private async connect(userId: string, code: string): Promise<void> {
    const { google, redirectUri, transaction } = this.deps;
    const { refreshToken, profile, accessToken, expiresAt } = await google.exchangeCode({
      purpose: "calendar",
      code,
      redirectUri,
    });
    if (!refreshToken) {
      throw new Error("Google sent no refresh token");
    }
    const calendars = await google.listWritableCalendars(accessToken);

    await transaction(async ({ connections, events, outbox }) => {
      const current = await connections.find(userId);
      if (current && current.email !== profile.email) {
        await outbox.add({ kind: GoogleJobKind.Revoke, data: toRevokeData(current) });
      }
      await connections.save({
        userId,
        email: profile.email,
        refreshToken,
        access: { accessToken, expiresAt },
        calendarId: pickCalendar(calendars, current?.calendarId),
      });
      await events.forgetOtherCalendars(
        userId,
        calendars.map(({ id }) => id),
      );
      await events.markAllUnsynced(userId);
      await outbox.add({ kind: GoogleJobKind.SyncAll, data: { tutorId: userId } });
    });
  }
}
