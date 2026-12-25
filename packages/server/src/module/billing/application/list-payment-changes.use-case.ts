import type { ListPaymentChangesInputType, PaymentChangeDtoType } from "@workspace/contract/billing/payment.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { AccountStudentPortType } from "#src/module/billing/application/port/account.port";
import type { PaymentRepositoryType } from "#src/module/billing/application/port/payment.port";
import { toPaymentValues } from "#src/module/billing/domain/payment.entity";
import { PaymentErrors } from "#src/module/billing/domain/payment.error";

export class ListPaymentChangesUseCase {
  constructor(
    private readonly payments: PaymentRepositoryType,
    private readonly students: AccountStudentPortType,
  ) {}

  async execute({ workspace }: ScopeType, { id }: ListPaymentChangesInputType): Promise<PaymentChangeDtoType[]> {
    const [student] = await this.students.listOfTutor(workspace.userId, [id]);
    if (!student) {
      throw PaymentErrors.studentNotFound();
    }

    const { currency, tutorId } = student;
    const [revisions, payments] = await Promise.all([this.payments.listRevisions(id), this.payments.listByStudent(id)]);
    // Newest first, so the values after a change are those the next newer change replaced, or the current ones.
    const later = new Map(payments.map((payment) => [payment.id, toPaymentValues(payment)]));
    return revisions.map(({ id: changeId, paymentId, changedBy, previous, createdAt }) => {
      const after = later.get(paymentId) ?? null;
      later.set(paymentId, previous);
      return {
        id: changeId,
        changedAt: createdAt,
        isByAdmin: changedBy !== tutorId,
        currency,
        before: previous,
        after,
      };
    });
  }
}
