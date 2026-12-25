import { ChargeKind, type SetLessonDiscountInputType } from "@workspace/contract/billing/charge.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  ChargeRepositoryType,
  FindOwnStudentType,
  SetLessonDiscountType,
} from "#src/module/billing/application/port/charge.port";
import { requireOwnCharge } from "#src/module/billing/application/require-own-charge";
import { BillingErrors } from "#src/module/billing/domain/billing.error";

export class SetLessonDiscountUseCase {
  constructor(
    private readonly charges: ChargeRepositoryType,
    private readonly findOwnStudent: FindOwnStudentType,
    private readonly setLessonDiscount: SetLessonDiscountType,
  ) {}

  async execute(scope: ScopeType, { id, discount }: SetLessonDiscountInputType): Promise<void> {
    const { lessonId, studentId } = await requireOwnCharge({
      scope,
      charge: await this.charges.findById(id),
      kind: ChargeKind.Lesson,
      findOwnStudent: this.findOwnStudent,
    });
    if (lessonId === null) {
      throw BillingErrors.chargeNotFound();
    }

    const result = await this.setLessonDiscount(scope, { lessonId, studentId, discount });
    if (result !== "saved") {
      throw result === "too_large" ? BillingErrors.discountTooLarge() : BillingErrors.chargeNotFound();
    }
  }
}
