import { randomUUID } from "node:crypto";
import type { ChargeRepositoryType } from "#src/module/billing/application/port/charge.port";
import type { BillableLessonType } from "#src/module/billing/domain/charge.entity";

export class RecalculateLessonChargesUseCase {
  constructor(private readonly charges: ChargeRepositoryType) {}

  async execute({ id, status, endsAt, participants }: BillableLessonType): Promise<void> {
    const charged = status === "scheduled" ? [] : participants.filter(({ isCharged }) => isCharged);

    await this.charges.deleteLessonChargesExcept(
      id,
      charged.map(({ studentId }) => studentId),
    );
    await this.charges.saveLessonCharges(
      charged.map(({ studentId, price, discount, currency }) => ({
        id: randomUUID(),
        lessonId: id,
        studentId,
        amount: price,
        discount,
        currency,
        chargedAt: endsAt,
      })),
    );
  }
}
