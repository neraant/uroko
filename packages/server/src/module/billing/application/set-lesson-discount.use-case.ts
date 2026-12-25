import { ChargeKind, type SetLessonDiscountInputType } from "@workspace/contract/billing/charge.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  ChargeRepositoryType,
  FindStudentType,
  SetLessonDiscountType,
} from "#src/module/billing/application/port/charge.port";
import { requireOwnCharge } from "#src/module/billing/application/require-own-charge";
import { BillingErrors } from "#src/module/billing/domain/billing.error";

export class SetLessonDiscountUseCase {
  constructor(
    private readonly charges: ChargeRepositoryType,
    private readonly findStudent: FindStudentType,
    private readonly setLessonDiscount: SetLessonDiscountType,
  ) {}

  async execute(scope: ScopeType, { id, discount }: SetLessonDiscountInputType): Promise<void> {
    const { lessonId, studentId } = await requireOwnCharge({
      scope,
      charge: await this.charges.findById(id),
      kind: ChargeKind.Lesson,
      findStudent: this.findStudent,
    });
    if (lessonId === null) {
      throw BillingErrors.chargeNotFound();
    }

    if (!(await this.setLessonDiscount(scope, { lessonId, studentId, discount }))) {
      throw BillingErrors.discountTooLarge();
    }
  }
}
