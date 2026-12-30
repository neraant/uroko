import { currencySchema } from "@workspace/contract/shared/currency.schema";
import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { paymentRevisionTable, paymentTable } from "@workspace/database/schema/billing.schema";
import { and, desc, eq, getTableColumns, isNull } from "drizzle-orm";
import type {
  PaymentRepositoryType,
  PaymentTransactionType,
  StudentCardPortType,
} from "#src/module/billing/application/port/payment.port";
import type { PaymentRevisionType, PaymentType } from "#src/module/billing/domain/payment.entity";

const { updatedAt: _updatedAt, ...columns } = getTableColumns(paymentTable);
export const paymentColumns = columns;

export class PaymentDrizzleRepository implements PaymentRepositoryType {
  constructor(private readonly db: DbClientType) {}

  async insert(payment: PaymentType): Promise<void> {
    await this.db.insert(paymentTable).values(payment);
  }

  async findByIdForUpdate(id: string): Promise<PaymentType | null> {
    const [row] = await this.db.select(paymentColumns).from(paymentTable).where(eq(paymentTable.id, id)).for("update");
    return row ? toPayment(row) : null;
  }

  async update({ id, ...changes }: PaymentType): Promise<void> {
    await this.db.update(paymentTable).set(changes).where(eq(paymentTable.id, id));
  }

  async insertRevision({ previous, ...revision }: PaymentRevisionType): Promise<void> {
    await this.db.insert(paymentRevisionTable).values({
      ...revision,
      previousAmount: previous.amount,
      previousPaidOn: previous.paidOn,
      previousMethod: previous.method,
      previousComment: previous.comment,
    });
  }

  async listByStudent(studentId: string): Promise<PaymentType[]> {
    const rows = await this.db
      .select(paymentColumns)
      .from(paymentTable)
      .where(and(eq(paymentTable.studentId, studentId), isNull(paymentTable.deletedAt)))
      .orderBy(desc(paymentTable.paidOn), desc(paymentTable.createdAt), desc(paymentTable.id));
    return rows.map(toPayment);
  }

  async listRevisions(studentId: string): Promise<PaymentRevisionType[]> {
    const rows = await this.db
      .select({ revision: paymentRevisionTable })
      .from(paymentRevisionTable)
      .innerJoin(paymentTable, eq(paymentRevisionTable.paymentId, paymentTable.id))
      .where(eq(paymentTable.studentId, studentId))
      .orderBy(desc(paymentRevisionTable.createdAt), desc(paymentRevisionTable.id));
    return rows.map(({ revision }) => ({
      id: revision.id,
      paymentId: revision.paymentId,
      changedBy: revision.changedBy,
      previous: {
        amount: revision.previousAmount,
        paidOn: revision.previousPaidOn,
        method: revision.previousMethod,
        comment: revision.previousComment,
      },
      createdAt: revision.createdAt,
    }));
  }
}

export const createPaymentTransaction =
  (db: DatabaseType, bindStudents: (tx: TransactionType) => StudentCardPortType): PaymentTransactionType =>
  (work) =>
    db.transaction((tx) => work({ payments: new PaymentDrizzleRepository(tx), students: bindStudents(tx) }));

type PaymentRecordType = Omit<PaymentType, "currency"> & { currency: string };

export function toPayment(row: PaymentRecordType): PaymentType {
  return { ...row, currency: currencySchema.parse(row.currency) };
}
