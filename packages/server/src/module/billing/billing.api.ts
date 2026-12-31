import { NotificationType } from "@workspace/contract/notification/notification.schema";
import type { DatabaseType, DbClientType, TransactionType } from "@workspace/database/client";
import { ChangePaymentUseCase } from "#src/module/billing/application/change-payment.use-case";
import { CreateChargeUseCase } from "#src/module/billing/application/create-charge.use-case";
import { DeleteChargeUseCase } from "#src/module/billing/application/delete-charge.use-case";
import { GetAccountUseCase } from "#src/module/billing/application/get-account.use-case";
import { GetBalancesUseCase } from "#src/module/billing/application/get-balances.use-case";
import { GetPeriodTotalsUseCase } from "#src/module/billing/application/get-period-totals.use-case";
import { ListAccountsUseCase } from "#src/module/billing/application/list-accounts.use-case";
import { ListChargesUseCase } from "#src/module/billing/application/list-charges.use-case";
import { ListDebtsUseCase } from "#src/module/billing/application/list-debts.use-case";
import { ListLessonPaymentsUseCase } from "#src/module/billing/application/list-lesson-payments.use-case";
import { ListPaymentChangesUseCase } from "#src/module/billing/application/list-payment-changes.use-case";
import { ListPeriodPaymentsUseCase } from "#src/module/billing/application/list-period-payments.use-case";
import type { AccountStudentPortType, TutorPortType } from "#src/module/billing/application/port/account.port";
import type { FindOwnStudentType } from "#src/module/billing/application/port/charge.port";
import type {
  GetTimeZoneType,
  ReminderLogPortType,
  ReminderTransactionType,
  TutorStudentsPortType,
} from "#src/module/billing/application/port/overview.port";
import { RecalculateLessonChargesUseCase } from "#src/module/billing/application/recalculate-lesson-charges.use-case";
import { RecordPaymentUseCase } from "#src/module/billing/application/record-payment.use-case";
import { RemindDebtorUseCase } from "#src/module/billing/application/remind-debtor.use-case";
import { SetLessonDiscountUseCase } from "#src/module/billing/application/set-lesson-discount.use-case";
import { UpdateChargeUseCase } from "#src/module/billing/application/update-charge.use-case";
import { AccountDrizzleRepository } from "#src/module/billing/infrastructure/account.drizzle.repository";
import {
  ChargeDrizzleRepository,
  createChargeTransaction,
} from "#src/module/billing/infrastructure/charge.drizzle.repository";
import { OverviewDrizzleRepository } from "#src/module/billing/infrastructure/overview.drizzle.repository";
import {
  createPaymentTransaction,
  PaymentDrizzleRepository,
} from "#src/module/billing/infrastructure/payment.drizzle.repository";
import { createBillingRouter } from "#src/module/billing/transport/billing.router";
import type { LessonApiType } from "#src/module/lesson/lesson.api";
import type { NotificationApiType, NotificationHistoryApiType } from "#src/module/notification/notification.api";
import type { ProfileApiType } from "#src/module/profile/profile.api";
import type { StudentApiType } from "#src/module/student/student.api";
import { countPaymentsOfStudents } from "#src/module/billing/infrastructure/payment-loss.query";
import type { AppModuleType } from "#src/shared/module/app.module";

const DEFAULT_TIME_ZONE = "UTC";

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
    notification: { api: NotificationApiType & NotificationHistoryApiType };
    profile: { api: ProfileApiType };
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

  const overview = new OverviewDrizzleRepository(db);
  const tutorStudents: TutorStudentsPortType = {
    listOfTutorWithAnyAccess: (tutorId) => modules().student.api.listOfTutorWithAnyAccess(tutorId),
  };
  const getTimeZone: GetTimeZoneType = async (userId) =>
    (await modules().profile.api.findPreferences(userId))?.timeZone ?? DEFAULT_TIME_ZONE;
  const remindersOn = (client: DbClientType): ReminderLogPortType => ({
    listLastReminders: (studentIds) =>
      modules().notification.api.bindTo(client).listLastCreated(NotificationType.PaymentReminder, studentIds),
  });
  const reminderTransaction: ReminderTransactionType = (work) =>
    db.transaction((tx) =>
      work({
        findStudentForUpdate: (id) => modules().student.api.bindTo(tx).findForUpdate(id),
        accounts: new AccountDrizzleRepository(tx),
        reminders: remindersOn(tx),
        notify: (notification) => modules().notification.api.notify(tx, notification),
      }),
    );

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
      listDebts: new ListDebtsUseCase(tutorStudents, getBalances, remindersOn(db), getTimeZone),
      remindDebtor: new RemindDebtorUseCase(reminderTransaction, getTimeZone),
      getPeriodTotals: new GetPeriodTotalsUseCase(overview, tutorStudents, getTimeZone),
      listPeriodPayments: new ListPeriodPaymentsUseCase(overview, tutorStudents),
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
    deletion: [
      {
        countLosses: async (userId) => {
          const cards = await modules().student.api.listOfTutorWithAnyAccess(userId);
          const studentIds = cards.map(({ id }) => id);
          return { payments: await countPaymentsOfStudents(db, studentIds) };
        },
      },
    ],
  } satisfies AppModuleType<TransactionType>;
}
