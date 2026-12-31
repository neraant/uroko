import { randomUUID } from "node:crypto";
import { isOwnWorkspace } from "@workspace/contract/shared/scope.permission";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  AccountDeletionTransactionType,
  DeletionLinkType,
} from "#src/module/profile/application/port/account-deletion.port";
import { createDeletionEmailJob } from "#src/module/profile/application/send-deletion-email.job";
import { AccountDeletionErrors } from "#src/module/profile/domain/account-deletion.error";

const LINK_LIFETIME_MS = 60 * 60 * 1000;
const MAX_OPEN_LINKS = 5;

export class RequestAccountDeletionUseCase {
  constructor(
    private readonly transaction: AccountDeletionTransactionType,
    private readonly link: DeletionLinkType,
  ) {}

  async execute(scope: ScopeType): Promise<void> {
    if (!isOwnWorkspace(scope)) {
      throw AccountDeletionErrors.notOwnAccount();
    }
    const { userId, role } = scope.actor;
    const now = new Date();

    await this.transaction(async ({ accounts, outbox }) => {
      await accounts.lockWithRivalAdmins(userId, role);
      if (await accounts.isLastAdmin(userId)) {
        throw AccountDeletionErrors.lastAdmin();
      }
      if ((await accounts.countOpenRequests(userId, now)) >= MAX_OPEN_LINKS) {
        throw AccountDeletionErrors.tooManyEmails();
      }
      const id = randomUUID();
      const expiresAt = new Date(now.getTime() + LINK_LIFETIME_MS);
      await accounts.saveRequest({ id, tokenHash: this.link.hashTokenOf(id), userId, expiresAt });
      await outbox.add(createDeletionEmailJob(id));
    });
  }
}
