import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { PaymentRevisionType, PaymentType } from "#src/module/billing/domain/payment.entity";

export type PaymentRepositoryType = {
  insert(payment: PaymentType): Promise<void>;
  findByIdForUpdate(id: string): Promise<PaymentType | null>;
  update(payment: PaymentType): Promise<void>;
  insertRevision(revision: PaymentRevisionType): Promise<void>;
  listByStudent(studentId: string): Promise<PaymentType[]>;
  listRevisions(studentId: string): Promise<PaymentRevisionType[]>;
};

export type StudentCardPortType = {
  /** Holds the card until the end of the transaction, so its currency cannot change under a new payment. */
  findForUpdate(studentId: string): Promise<{ tutorId: string; currency: CurrencyType } | null>;
};

export type PaymentTransactionType = <T>(
  work: (repos: { payments: PaymentRepositoryType; students: StudentCardPortType }) => Promise<T>,
) => Promise<T>;
