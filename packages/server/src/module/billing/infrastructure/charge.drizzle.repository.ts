import { ChargeKind } from "@workspace/contract/billing/charge.schema";
import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { and, desc, eq, notInArray, sql } from "drizzle-orm";
import type {
  ChargeRepositoryType,
  ChargeStudentLockType,
  ChargeTransactionType,
} from "#src/module/billing/application/port/charge.port";
import type { ChargeType, LessonChargeType } from "#src/module/billing/domain/charge.entity";

const columns = {
  id: chargeTable.id,
  studentId: chargeTable.studentId,
  kind: chargeTable.kind,
  lessonId: chargeTable.lessonId,
  description: chargeTable.description,
  amount: chargeTable.amount,
  discount: chargeTable.discount,
  currency: chargeTable.currency,
  chargedAt: chargeTable.chargedAt,
};

const toCharge = (row: Omit<ChargeType, "currency"> & { currency: string }): ChargeType => ({
  ...row,
  currency: currencySchema.parse(row.currency),
});

export class ChargeDrizzleRepository implements ChargeRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(charge: ChargeType): Promise<void> {
    await this.db.insert(chargeTable).values(charge);
  }

  async update({ id, ...changes }: ChargeType): Promise<boolean> {
    const updated = await this.db
      .update(chargeTable)
      .set(changes)
      .where(eq(chargeTable.id, id))
      .returning({ id: chargeTable.id });
    return updated.length > 0;
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(chargeTable).where(eq(chargeTable.id, id));
  }

  async findById(id: string): Promise<ChargeType | null> {
    const [row] = await this.db.select(columns).from(chargeTable).where(eq(chargeTable.id, id));
    return row ? toCharge(row) : null;
  }

  async listByStudent(studentId: string): Promise<ChargeType[]> {
    const rows = await this.db
      .select(columns)
      .from(chargeTable)
      .where(eq(chargeTable.studentId, studentId))
      .orderBy(desc(chargeTable.chargedAt), desc(chargeTable.createdAt), desc(chargeTable.id));
    return rows.map(toCharge);
  }

  async saveLessonCharges(charges: LessonChargeType[]): Promise<void> {
    if (charges.length === 0) {
      return;
    }
    await this.db
      .insert(chargeTable)
      .values(charges.map((charge) => ({ ...charge, kind: ChargeKind.Lesson })))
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
}

export const createChargeTransaction =
  (db: DatabaseType, bindStudents: (tx: TransactionType) => ChargeStudentLockType): ChargeTransactionType =>
  (work) =>
    db.transaction((tx) => work({ charges: new ChargeDrizzleRepository(tx), students: bindStudents(tx) }));
