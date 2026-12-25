import { randomUUID } from "node:crypto";
import type {
  DeletePaymentInputType,
  PaymentDtoType,
  UpdatePaymentInputType,
} from "@workspace/contract/billing/payment.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { canEditStudent } from "@workspace/contract/student/student.permission";
import { toPaymentDto } from "#src/module/billing/application/mapper/payment.mapper";
import type { PaymentTransactionType } from "#src/module/billing/application/port/payment.port";
import { isSamePayment, type PaymentType, toPaymentValues } from "#src/module/billing/domain/payment.entity";
import { PaymentErrors } from "#src/module/billing/domain/payment.error";

export class ChangePaymentUseCase {
  constructor(private readonly transaction: PaymentTransactionType) {}

  async update(scope: ScopeType, { id, ...values }: UpdatePaymentInputType): Promise<PaymentDtoType> {
    return toPaymentDto(await this.change(scope, id, (payment) => ({ ...payment, ...values })));
  }

  async delete(scope: ScopeType, { id }: DeletePaymentInputType): Promise<void> {
    await this.change(scope, id, (payment, now) => ({ ...payment, deletedAt: now }));
  }

  private change(
    scope: ScopeType,
    id: string,
    apply: (payment: PaymentType, now: Date) => PaymentType,
  ): Promise<PaymentType> {
    return this.transaction(async ({ payments, students }) => {
      const payment = await payments.findByIdForUpdate(id);
      const student = payment && (await students.findForUpdate(payment.studentId));
      if (!student || payment.deletedAt || !canEditStudent(scope, student)) {
        throw PaymentErrors.notFound();
      }

      const now = new Date();
      const changed = apply(payment, now);
      if (!changed.deletedAt && isSamePayment(payment, changed)) {
        return payment;
      }
      await payments.update(changed);
      await payments.insertRevision({
        id: randomUUID(),
        paymentId: id,
        changedBy: scope.actor.userId,
        previous: toPaymentValues(payment),
        createdAt: now,
      });
      return changed;
    });
  }
}
