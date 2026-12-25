import type { AccountSummaryType } from "@workspace/contract/billing/account.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GetBalancesUseCase } from "#src/module/billing/application/get-balances.use-case";
import type { AccountStudentPortType, TutorPortType } from "#src/module/billing/application/port/account.port";

export class ListAccountsUseCase {
  constructor(
    private readonly students: AccountStudentPortType,
    private readonly tutors: TutorPortType,
    private readonly getBalances: GetBalancesUseCase,
  ) {}

  async execute({ workspace }: ScopeType): Promise<AccountSummaryType[]> {
    const cards = await this.students.listOfUser(workspace.userId);
    const balances = await this.getBalances.execute(cards.map(({ id }) => id));
    return Promise.all(
      cards.map(async ({ id, tutorId, currency }) => ({
        studentId: id,
        tutorName: (await this.tutors.findName(tutorId)) ?? "",
        currency,
        balance: balances.get(id) ?? 0,
      })),
    );
  }
}
