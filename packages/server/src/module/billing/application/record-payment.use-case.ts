import { randomUUID } from "node:crypto";
import type { PaymentDtoType, RecordPaymentInputType } from "@workspace/contract/billing/payment.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { canEditStudent } from "@workspace/contract/student/student.permission";
import { toPaymentDto } from "#src/module/billing/application/mapper/payment.mapper";
import type { PaymentTransactionType } from "#src/module/billing/application/port/payment.port";
import type { PaymentType } from "#src/module/billing/domain/payment.entity";
import { PaymentErrors } from "#src/module/billing/domain/payment.error";

export class RecordPaymentUseCase {
  constructor(private readonly transaction: PaymentTransactionType) {}

  async execute(scope: ScopeType, { studentId, ...values }: RecordPaymentInputType): Promise<PaymentDtoType> {
    return this.transaction(async ({ payments, students }) => {
      const student = await students.findForUpdate(studentId);
      if (!student || !canEditStudent(scope, student)) {
        throw PaymentErrors.studentNotFound();
      }

      const payment: PaymentType = {
        ...values,
        id: randomUUID(),
        studentId,
        currency: student.currency,
        deletedAt: null,
        createdAt: new Date(),
      };
      await payments.insert(payment);
      return toPaymentDto(payment);
    });
  }
}
