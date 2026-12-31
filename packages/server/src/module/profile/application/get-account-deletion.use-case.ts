import { type AccountDeletionDtoType, DeletionLoss } from "@workspace/contract/profile/account-deletion.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  AccountRepositoryType,
  CountLossesType,
} from "#src/module/profile/application/port/account-deletion.port";

export class GetAccountDeletionUseCase {
  constructor(
    private readonly accounts: AccountRepositoryType,
    private readonly countLosses: CountLossesType,
  ) {}

  async execute({ workspace: { userId, role } }: ScopeType): Promise<AccountDeletionDtoType> {
    const [losses, isLastAdmin] = await Promise.all([this.countLosses(userId), this.accounts.isLastAdmin(userId)]);
    return {
      losses: Object.values(DeletionLoss).flatMap((kind) => {
        const count = losses[kind] ?? 0;
        return count > 0 ? [{ kind, count }] : [];
      }),
      role,
      isLastAdmin,
    };
  }
}
