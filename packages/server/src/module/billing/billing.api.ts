import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { ChangePaymentUseCase } from "#src/module/billing/application/change-payment.use-case";
import { GetAccountUseCase } from "#src/module/billing/application/get-account.use-case";
import { GetBalancesUseCase } from "#src/module/billing/application/get-balances.use-case";
import { ListAccountsUseCase } from "#src/module/billing/application/list-accounts.use-case";
import { ListLessonPaymentsUseCase } from "#src/module/billing/application/list-lesson-payments.use-case";
import { ListPaymentChangesUseCase } from "#src/module/billing/application/list-payment-changes.use-case";
import type { AccountStudentPortType, TutorPortType } from "#src/module/billing/application/port/account.port";
import { RecordPaymentUseCase } from "#src/module/billing/application/record-payment.use-case";
import { AccountDrizzleRepository } from "#src/module/billing/infrastructure/account.drizzle.repository";
import {
  createPaymentTransaction,
  PaymentDrizzleRepository,
} from "#src/module/billing/infrastructure/payment.drizzle.repository";
import { createBillingRouter } from "#src/module/billing/transport/billing.router";
import type { LessonApiType } from "#src/module/lesson/lesson.api";
import type { StudentApiType } from "#src/module/student/student.api";
import type { AppModuleType } from "#src/shared/module/app.module";

export type BillingApiType = {
  getBalances(studentIds: string[]): Promise<Map<string, number>>;
  /** Reads inside a transaction. */
  bindTo(client: DbClientType): { hasRecords(studentId: string): Promise<boolean> };
};

type BillingModuleDepsType = {
  db: DatabaseType;
  modules: () => {
    auth: { api: { findWorkspace(userId: string): Promise<{ name: string } | null> } };
    lesson: { api: LessonApiType };
    student: { api: StudentApiType };
  };
};

export function createBillingModule({ db, modules }: BillingModuleDepsType) {
  const accounts = new AccountDrizzleRepository(db);
  const payments = new PaymentDrizzleRepository(db);
  const students: AccountStudentPortType = {
    listOfTutor: (tutorId, ids) => modules().student.api.listOfTutor(tutorId, ids),
    listOfUser: (userId) => modules().student.api.listOfUser(userId),
  };
  const tutors: TutorPortType = {
    findName: async (tutorId) => (await modules().auth.api.findWorkspace(tutorId))?.name ?? null,
  };
  const transaction = createPaymentTransaction(db, (tx) => ({
    findForUpdate: (id) => modules().student.api.bindTo(tx).findForUpdate(id),
  }));
  const getBalances = new GetBalancesUseCase(accounts);

  const api: BillingApiType = {
    getBalances: (studentIds) => getBalances.execute(studentIds),
    bindTo: (client) => new AccountDrizzleRepository(client),
  };

  return {
    api,
    router: createBillingRouter({
      listAccounts: new ListAccountsUseCase(students, tutors, getBalances),
      getAccount: new GetAccountUseCase(accounts, payments, students),
      listLessonPayments: new ListLessonPaymentsUseCase(accounts, students, {
        open: (scope, id) => modules().lesson.api.open(scope, id),
      }),
      recordPayment: new RecordPaymentUseCase(transaction),
      changePayment: new ChangePaymentUseCase(transaction),
      listPaymentChanges: new ListPaymentChangesUseCase(payments, students),
    }),
    events: {},
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
