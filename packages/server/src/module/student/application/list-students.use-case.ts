import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import {
  type ListStudentsInputType,
  StudentBalance,
  type StudentListItemType,
  type StudentPageType,
} from "@workspace/contract/student/student.schema";
import type {
  BalancePortType,
  LessonPortType,
  StudentRepositoryType,
} from "#src/module/student/application/port/student.port";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListStudentsUseCase {
  constructor(
    private readonly students: StudentRepositoryType,
    private readonly lessons: () => LessonPortType,
    private readonly billing: () => BalancePortType,
  ) {}

  async execute(
    { workspace }: ScopeType,
    { cursor, limit, balance, ...filters }: ListStudentsInputType,
  ): Promise<StudentPageType> {
    const rows = await this.students.listByTutor({
      ...filters,
      ids: balance === StudentBalance.Debt ? await this.listDebtors(workspace.userId) : undefined,
      tutorId: workspace.userId,
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    const { items, nextCursor } = toPage(rows, limit);
    const ids = items.map(({ id }) => id);
    const [nextLessons, balances] = await Promise.all([this.lessons().listNext(ids), this.billing().getBalances(ids)]);

    return {
      items: items.map(({ currency, ...student }) => ({
        ...student,
        nextLessonAt: nextLessons.get(student.id)?.startsAt ?? null,
        debt: toDebt(balances.get(student.id) ?? 0, currency),
      })),
      nextCursor,
    };
  }

  private async listDebtors(tutorId: string): Promise<string[]> {
    const balances = await this.billing().getBalances(await this.students.listIds(tutorId));
    return [...balances].filter(([, balance]) => balance < 0).map(([id]) => id);
  }
}

const toDebt = (balance: number, currency: CurrencyType): StudentListItemType["debt"] =>
  balance < 0 ? { amount: -balance, currency } : null;
