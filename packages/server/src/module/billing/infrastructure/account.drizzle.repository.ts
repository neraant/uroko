import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DbClientType } from "@workspace/database/client";
import { chargeTable, paymentTable } from "@workspace/database/schema/billing.schema";
import { and, eq, inArray, isNull, sum } from "drizzle-orm";
import type { AccountChargeRowType, AccountRepositoryType } from "#src/module/billing/application/port/account.port";

export class AccountDrizzleRepository implements AccountRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async listCharges(studentIds: string[]): Promise<AccountChargeRowType[]> {
    const { id, studentId, kind, lessonId, description, amount, discount, currency, chargedAt, createdAt } =
      chargeTable;
    const rows = await this.db
      .select({ id, studentId, kind, lessonId, description, amount, discount, currency, chargedAt, createdAt })
      .from(chargeTable)
      .where(inArray(studentId, studentIds));
    return rows.map((row) => ({ ...row, currency: currencySchema.parse(row.currency) }));
  }

  async sumPayments(studentIds: string[]): Promise<Map<string, number>> {
    const rows = await this.db
      .select({ studentId: paymentTable.studentId, total: sum(paymentTable.amount).mapWith(Number) })
      .from(paymentTable)
      .where(and(inArray(paymentTable.studentId, studentIds), isNull(paymentTable.deletedAt)))
      .groupBy(paymentTable.studentId);
    return new Map(rows.map(({ studentId, total }) => [studentId, total]));
  }

  async hasRecords(studentId: string): Promise<boolean> {
    const [charge] = await this.db
      .select({ id: chargeTable.id })
      .from(chargeTable)
      .where(eq(chargeTable.studentId, studentId))
      .limit(1);
    if (charge) {
      return true;
    }
    const [payment] = await this.db
      .select({ id: paymentTable.id })
      .from(paymentTable)
      .where(eq(paymentTable.studentId, studentId))
      .limit(1);
    return payment !== undefined;
  }
}
