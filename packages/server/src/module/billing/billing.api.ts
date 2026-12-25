import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { ChangePaymentUseCase } from "#src/module/billing/application/change-payment.use-case";
import { CreateChargeUseCase } from "#src/module/billing/application/create-charge.use-case";
import { DeleteChargeUseCase } from "#src/module/billing/application/delete-charge.use-case";
import { GetAccountUseCase } from "#src/module/billing/application/get-account.use-case";
import { GetBalancesUseCase } from "#src/module/billing/application/get-balances.use-case";
import { ListAccountsUseCase } from "#src/module/billing/application/list-accounts.use-case";
import { ListChargesUseCase } from "#src/module/billing/application/list-charges.use-case";
import { ListLessonPaymentsUseCase } from "#src/module/billing/application/list-lesson-payments.use-case";
import { ListPaymentChangesUseCase } from "#src/module/billing/application/list-payment-changes.use-case";
import type { AccountStudentPortType, TutorPortType } from "#src/module/billing/application/port/account.port";
import type { FindOwnStudentType } from "#src/module/billing/application/port/charge.port";
import { RecalculateLessonChargesUseCase } from "#src/module/billing/application/recalculate-lesson-charges.use-case";
import { RecordPaymentUseCase } from "#src/module/billing/application/record-payment.use-case";
import { SetLessonDiscountUseCase } from "#src/module/billing/application/set-lesson-discount.use-case";
import { UpdateChargeUseCase } from "#src/module/billing/application/update-charge.use-case";
import { AccountDrizzleRepository } from "#src/module/billing/infrastructure/account.drizzle.repository";
import {
  ChargeDrizzleRepository,
  createChargeTransaction,
} from "#src/module/billing/infrastructure/charge.drizzle.repository";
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
  bindTo(client: DbClientType): { hasRecords(studentId: string): Promise<boolean> };
};

type BillingDepsType = {
  db: DatabaseType;
  modules: () => {
    auth: { api: { findWorkspace(userId: string): Promise<{ name: string } | null> } };
    student: { api: StudentApiType };
    lesson: { api: LessonApiType };
  };
};

export function createBillingModule({ db, modules }: BillingDepsType) {
  const charges = new ChargeDrizzleRepository(db);
  const accounts = new AccountDrizzleRepository(db);
  const payments = new PaymentDrizzleRepository(db);
  const findOwnStudent: FindOwnStudentType = async ({ workspace }, studentId) => {
    const [student] = await modules().student.api.listOfTutor(workspace.userId, [studentId]);
    return student ?? null;
  };
  const students: AccountStudentPortType = {
    listOfTutor: (tutorId, ids) => modules().student.api.listOfTutor(tutorId, ids),
    listOfUser: (userId) => modules().student.api.listOfUser(userId),
  };
  const tutors: TutorPortType = {
    findName: async (tutorId) => (await modules().auth.api.findWorkspace(tutorId))?.name ?? null,
  };
  const lockStudent = (tx: TransactionType) => ({
    findForUpdate: (id: string) => modules().student.api.bindTo(tx).findForUpdate(id),
  });
  const paymentTransaction = createPaymentTransaction(db, lockStudent);
  const chargeTransaction = createChargeTransaction(db, lockStudent);
  const getBalances = new GetBalancesUseCase(accounts);

  async function recalculate({ lessonId }: { lessonId: string }, tx: TransactionType): Promise<void> {
    const lesson = await modules().lesson.api.bindTo(tx).find(lessonId);
    if (lesson) {
      await new RecalculateLessonChargesUseCase(new ChargeDrizzleRepository(tx)).execute(lesson);
    }
  }

  const api: BillingApiType = {
    getBalances: (studentIds) => getBalances.execute(studentIds),
    bindTo: (client) => new AccountDrizzleRepository(client),
  };

  return {
    api,
    router: createBillingRouter({
      listCharges: new ListChargesUseCase(charges, findOwnStudent),
      createCharge: new CreateChargeUseCase(chargeTransaction),
      updateCharge: new UpdateChargeUseCase(charges, findOwnStudent),
      setLessonDiscount: new SetLessonDiscountUseCase(charges, findOwnStudent, (scope, discount) =>
        modules().lesson.api.setDiscount(scope, discount),
      ),
      deleteCharge: new DeleteChargeUseCase(charges, findOwnStudent),
      listAccounts: new ListAccountsUseCase(students, tutors, getBalances),
      getAccount: new GetAccountUseCase(accounts, payments, students),
      listLessonPayments: new ListLessonPaymentsUseCase(accounts, students, {
        open: (scope, id) => modules().lesson.api.open(scope, id),
      }),
      recordPayment: new RecordPaymentUseCase(paymentTransaction),
      changePayment: new ChangePaymentUseCase(paymentTransaction),
      listPaymentChanges: new ListPaymentChangesUseCase(payments, students),
    }),
    events: {
      "lesson.completed": recalculate,
      "lesson.cancelled": recalculate,
      "lesson.corrected": recalculate,
      "lesson.changed": recalculate,
    },
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
