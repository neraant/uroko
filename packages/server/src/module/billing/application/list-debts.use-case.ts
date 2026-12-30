import type { DebtOverviewType, DebtTotalType, DebtType } from "@workspace/contract/billing/overview.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { GetBalancesUseCase } from "#src/module/billing/application/get-balances.use-case";
import type {
  GetTimeZoneType,
  ReminderLogPortType,
  TutorStudentsPortType,
} from "#src/module/billing/application/port/overview.port";
import { getReminderState } from "#src/module/billing/domain/reminder.policy";

export class ListDebtsUseCase {
  constructor(
    private readonly students: TutorStudentsPortType,
    private readonly getBalances: GetBalancesUseCase,
    private readonly reminders: ReminderLogPortType,
    private readonly getTimeZone: GetTimeZoneType,
  ) {}

  async execute({ workspace }: ScopeType): Promise<DebtOverviewType> {
    const students = await this.students.listOfTutorWithAnyAccess(workspace.userId);
    const balances = await this.getBalances.execute(students.map(({ id }) => id));
    const debtors = students.filter(({ id }) => (balances.get(id) ?? 0) < 0);
    const [lastReminders, timeZone] = await Promise.all([
      this.reminders.listLastReminders(debtors.map(({ id }) => id)),
      this.getTimeZone(workspace.userId),
    ]);
    const now = new Date();
    const debts = debtors.map((student) => ({
      studentId: student.id,
      studentName: student.name,
      amount: -(balances.get(student.id) ?? 0),
      currency: student.currency,
      reminder: getReminderState(student, { lastSentAt: lastReminders.get(student.id), now, timeZone }),
    }));
    return { debts, totals: sumByCurrency(debts) };
  }
}

function sumByCurrency(debts: DebtType[]): DebtTotalType[] {
  const totals = new Map<DebtType["currency"], number>();
  for (const { currency, amount } of debts) {
    totals.set(currency, (totals.get(currency) ?? 0) + amount);
  }
  return [...totals].map(([currency, amount]) => ({ currency, amount })).toSorted(compareCurrency);
}

const compareCurrency = (a: DebtTotalType, b: DebtTotalType): number => a.currency.localeCompare(b.currency);
