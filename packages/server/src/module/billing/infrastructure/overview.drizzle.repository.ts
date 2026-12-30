import type { BillingPeriodType, PeriodTotalType } from "@workspace/contract/billing/overview.schema";
import { type CurrencyType, currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DbClientType } from "@workspace/database/client";
import { chargeTable, paymentTable } from "@workspace/database/schema/billing.schema";
import { and, asc, between, gte, inArray, isNull, lt, sql, sum } from "drizzle-orm";
import type { OverviewRepositoryType } from "#src/module/billing/application/port/overview.port";
import type { PaymentType } from "#src/module/billing/domain/payment.entity";
import { paymentColumns, toPayment } from "#src/module/billing/infrastructure/payment.drizzle.repository";

export class OverviewDrizzleRepository implements OverviewRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async sumPeriod(
    studentIds: string[],
    period: BillingPeriodType,
    { start, endExclusive }: { start: Date; endExclusive: Date },
  ): Promise<PeriodTotalType[]> {
    const [charges, payments] = await Promise.all([
      this.db
        .select({
          currency: chargeTable.currency,
          total: sum(sql`${chargeTable.amount} - ${chargeTable.discount}`).mapWith(Number),
        })
        .from(chargeTable)
        .where(
          and(
            inArray(chargeTable.studentId, studentIds),
            gte(chargeTable.chargedAt, start),
            lt(chargeTable.chargedAt, endExclusive),
          ),
        )
        .groupBy(chargeTable.currency),
      this.db
        .select({ currency: paymentTable.currency, total: sum(paymentTable.amount).mapWith(Number) })
        .from(paymentTable)
        .where(isPaidWithin(studentIds, period))
        .groupBy(paymentTable.currency),
    ]);
    const charged = toTotals(charges);
    const received = toTotals(payments);
    return [...new Set([...charged.keys(), ...received.keys()])].toSorted().map((currency) => ({
      currency,
      charged: charged.get(currency) ?? 0,
      received: received.get(currency) ?? 0,
    }));
  }

  async listPayments(studentIds: string[], period: BillingPeriodType): Promise<PaymentType[]> {
    const rows = await this.db
      .select(paymentColumns)
      .from(paymentTable)
      .where(isPaidWithin(studentIds, period))
      .orderBy(asc(paymentTable.paidOn), asc(paymentTable.createdAt), asc(paymentTable.id));
    return rows.map(toPayment);
  }
}

const isPaidWithin = (studentIds: string[], { from, to }: BillingPeriodType) =>
  and(
    inArray(paymentTable.studentId, studentIds),
    isNull(paymentTable.deletedAt),
    between(paymentTable.paidOn, from, to),
  );

const toTotals = (rows: { currency: string; total: number }[]): Map<CurrencyType, number> =>
  new Map(rows.map(({ currency, total }) => [currencySchema.parse(currency), total]));
