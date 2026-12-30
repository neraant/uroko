import type { BillingPeriodType, PeriodPaymentType } from "@workspace/contract/billing/overview.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { toPaymentDto } from "#src/module/billing/application/mapper/payment.mapper";
import type { OverviewRepositoryType, TutorStudentsPortType } from "#src/module/billing/application/port/overview.port";

export class ListPeriodPaymentsUseCase {
  constructor(
    private readonly overview: OverviewRepositoryType,
    private readonly students: TutorStudentsPortType,
  ) {}

  async execute({ workspace }: ScopeType, period: BillingPeriodType): Promise<PeriodPaymentType[]> {
    const students = await this.students.listOfTutorWithAnyAccess(workspace.userId);
    const names = new Map(students.map(({ id, name }) => [id, name]));
    const payments = await this.overview.listPayments([...names.keys()], period);
    return payments.map((payment) => ({
      ...toPaymentDto(payment),
      studentName: names.get(payment.studentId) ?? "",
    }));
  }
}
