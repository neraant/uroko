import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { AccountDtoType, GetAccountInputType } from "@workspace/contract/billing/account.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toPaymentDto } from "#src/module/billing/application/mapper/payment.mapper";
import type { AccountRepositoryType, AccountStudentPortType } from "#src/module/billing/application/port/account.port";
import type { PaymentRepositoryType } from "#src/module/billing/application/port/payment.port";
import { coverCharges, getBalance } from "#src/module/billing/domain/balance.policy";
import { PaymentErrors } from "#src/module/billing/domain/payment.error";

export class GetAccountUseCase {
  constructor(
    private readonly accounts: AccountRepositoryType,
    private readonly payments: PaymentRepositoryType,
    private readonly students: AccountStudentPortType,
  ) {}

  async execute({ workspace }: ScopeType, { id }: GetAccountInputType): Promise<AccountDtoType> {
    const visible =
      workspace.role === UserRole.Student
        ? await this.students.listOfUser(workspace.userId)
        : await this.students.listOfTutor(workspace.userId, [id]);
    const student = visible.find((card) => card.id === id);
    if (!student) {
      throw PaymentErrors.studentNotFound();
    }

    const [charges, payments] = await Promise.all([this.accounts.listCharges([id]), this.payments.listByStudent(id)]);
    const paid = payments.reduce((total, { amount }) => total + amount, 0);
    return {
      studentId: id,
      currency: student.currency,
      balance: getBalance(charges, paid),
      charges: coverCharges(charges, paid).toReversed(),
      payments: payments.map(toPaymentDto),
    };
  }
}
