import type { ConfirmDeletionInputType } from "@workspace/contract/profile/account-deletion.schema";
import { isOwnWorkspace } from "@workspace/contract/shared/scope.permission";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  AccountDeletionTransactionType,
  DeletionLinkType,
} from "#src/module/profile/application/port/account-deletion.port";
import { AccountDeletionErrors } from "#src/module/profile/domain/account-deletion.error";

export class ConfirmAccountDeletionUseCase {
  constructor(
    private readonly transaction: AccountDeletionTransactionType,
    private readonly link: DeletionLinkType,
  ) {}

  async execute(scope: ScopeType, { token }: ConfirmDeletionInputType): Promise<void> {
    if (!isOwnWorkspace(scope)) {
      throw AccountDeletionErrors.notOwnAccount();
    }
    const { userId, role } = scope.actor;
    const tokenHash = this.link.hashToken(token);

    await this.transaction(async ({ accounts, prepareModules, announceLater }) => {
      await accounts.lockWithRivalAdmins(userId, role);
      if (!(await accounts.hasOpenRequest({ tokenHash, userId }, new Date()))) {
        throw AccountDeletionErrors.linkInvalid();
      }
      if (await accounts.isLastAdmin(userId)) {
        throw AccountDeletionErrors.lastAdmin();
      }
      await prepareModules(userId);
      await accounts.delete(userId);
      await announceLater(userId);
    });
  }
}
