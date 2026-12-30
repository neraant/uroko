import { type RemindDebtorInputType, ReminderState } from "@workspace/contract/billing/overview.schema";
import { NotificationType } from "@workspace/contract/notification/notification.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { canEditStudent } from "@workspace/contract/student/student.permission";
import { GetBalancesUseCase } from "#src/module/billing/application/get-balances.use-case";
import type { GetTimeZoneType, ReminderTransactionType } from "#src/module/billing/application/port/overview.port";
import { BillingErrors } from "#src/module/billing/domain/billing.error";
import { ReminderErrors } from "#src/module/billing/domain/reminder.error";
import { getReminderState } from "#src/module/billing/domain/reminder.policy";
import { toZonedDay } from "#src/shared/time/zoned-day";

export class RemindDebtorUseCase {
  constructor(
    private readonly transaction: ReminderTransactionType,
    private readonly getTimeZone: GetTimeZoneType,
  ) {}

  async execute(scope: ScopeType, { studentId }: RemindDebtorInputType): Promise<void> {
    const { workspace } = scope;
    const timeZone = await this.getTimeZone(workspace.userId);

    await this.transaction(async ({ findStudentForUpdate, accounts, reminders, notify }) => {
      const student = await findStudentForUpdate(studentId);
      if (!student || !canEditStudent(scope, student)) {
        throw BillingErrors.studentNotFound();
      }

      const lastSentAt = (await reminders.listLastReminders([studentId])).get(studentId);
      const now = new Date();
      const state = getReminderState(student, { lastSentAt, now, timeZone });
      if (student.userId === null || state === ReminderState.NoAccount) {
        throw ReminderErrors.noAccount();
      }
      if (state === ReminderState.SentToday) {
        throw ReminderErrors.alreadySent();
      }
      const balance = (await new GetBalancesUseCase(accounts).execute([studentId])).get(studentId) ?? 0;
      if (balance >= 0) {
        throw ReminderErrors.noDebt();
      }

      await notify({
        type: NotificationType.PaymentReminder,
        data: { tutorName: workspace.name, debts: [{ amount: -balance, currency: student.currency }] },
        userId: student.userId,
        studentId,
        uniqueKey: `paymentReminder:${studentId}:${toZonedDay(now, timeZone)}`,
      });
    });
  }
}
