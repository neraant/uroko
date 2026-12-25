import type { AccountRepositoryType } from "#src/module/billing/application/port/account.port";
import { getBalance } from "#src/module/billing/domain/balance.policy";

export class GetBalancesUseCase {
  constructor(private readonly accounts: AccountRepositoryType) {}

  async execute(studentIds: string[]): Promise<Map<string, number>> {
    const [charges, paid] = await Promise.all([
      this.accounts.listCharges(studentIds),
      this.accounts.sumPayments(studentIds),
    ]);
    const balances = new Map(studentIds.map((id) => [id, paid.get(id) ?? 0]));
    for (const charge of charges) {
      balances.set(charge.studentId, getBalance([charge], balances.get(charge.studentId) ?? 0));
    }
    return balances;
  }
}
