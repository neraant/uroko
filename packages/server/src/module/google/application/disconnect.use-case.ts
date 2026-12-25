import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import {
  GoogleJobKind,
  type GoogleTransactionType,
  toRevokeData,
} from "#src/module/google/application/port/google.port";

export class DisconnectUseCase {
  constructor(private readonly transaction: GoogleTransactionType) {}

  async execute({ workspace: { userId } }: ScopeType): Promise<void> {
    await this.transaction(async ({ connections, outbox }) => {
      const connection = await connections.find(userId);
      if (connection) {
        await connections.delete(userId);
        await outbox.add({ kind: GoogleJobKind.Revoke, data: toRevokeData(connection) });
      }
    });
  }
}
