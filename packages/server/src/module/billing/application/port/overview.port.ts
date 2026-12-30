import type { BillingPeriodType, PeriodTotalType } from "@workspace/contract/billing/overview.schema";
import type { NotificationContentType } from "@workspace/contract/notification/notification.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { AccountRepositoryType } from "#src/module/billing/application/port/account.port";
import type { PaymentType } from "#src/module/billing/domain/payment.entity";

export type DebtorType = {
  id: string;
  tutorId: string;
  userId: string | null;
  name: string;
  currency: CurrencyType;
  access: "active" | "archived" | "disconnected";
};

export type TutorStudentsPortType = {
  /** Archived and disconnected students too: they may still owe. */
  listAllOfTutor(tutorId: string): Promise<DebtorType[]>;
};

export type ReminderLogPortType = {
  /** When each student was last reminded. A student who never was is not in the map. */
  listLastReminders(studentIds: string[]): Promise<Map<string, Date>>;
};

export type GetTimeZoneType = (userId: string) => Promise<string>;

export type OverviewRepositoryType = {
  sumPeriod(
    studentIds: string[],
    period: BillingPeriodType,
    chargedBetween: { start: Date; end: Date },
  ): Promise<PeriodTotalType[]>;
  listPayments(studentIds: string[], period: BillingPeriodType): Promise<PaymentType[]>;
};

type ReminderNotificationType = NotificationContentType & { userId: string; studentId: string; uniqueKey: string };

export type ReminderTransactionType = <T>(
  work: (repos: {
    /** Holds the card, so two reminders and a payment cannot run at the same time. */
    findStudentForUpdate: (studentId: string) => Promise<DebtorType | null>;
    accounts: AccountRepositoryType;
    reminders: ReminderLogPortType;
    notify: (notification: ReminderNotificationType) => Promise<void>;
  }) => Promise<T>,
) => Promise<T>;
