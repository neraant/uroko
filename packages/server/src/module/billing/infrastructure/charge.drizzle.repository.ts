import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DbClientType } from "@workspace/database/client";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { and, eq, notInArray, sql } from "drizzle-orm";
import type { ChargeRepositoryType } from "#src/module/billing/application/port/charge.port";
import type { LessonChargeType } from "#src/module/billing/domain/charge.entity";

export class ChargeDrizzleRepository implements ChargeRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async saveLessonCharges(charges: LessonChargeType[]): Promise<void> {
    if (charges.length === 0) {
      return;
    }
    await this.db
      .insert(chargeTable)
      .values(charges.map((charge) => ({ ...charge, kind: "lesson" as const })))
      .onConflictDoUpdate({
        target: [chargeTable.lessonId, chargeTable.studentId],
        set: {
          amount: sql`excluded.amount`,
          discount: sql`excluded.discount`,
          currency: sql`excluded.currency`,
          chargedAt: sql`excluded.charged_at`,
        },
      });
  }

  async deleteLessonChargesExcept(lessonId: string, studentIds: string[]): Promise<void> {
    await this.db
      .delete(chargeTable)
      .where(and(eq(chargeTable.lessonId, lessonId), notInArray(chargeTable.studentId, studentIds)));
  }

  async listByLesson(lessonId: string): Promise<LessonChargeType[]> {
    const { id, studentId, amount, discount, currency, chargedAt } = chargeTable;
    const rows = await this.db
      .select({ id, studentId, amount, discount, currency, chargedAt })
      .from(chargeTable)
      .where(eq(chargeTable.lessonId, lessonId));
    return rows.map((row) => ({ ...row, lessonId, currency: currencySchema.parse(row.currency) }));
  }
}
