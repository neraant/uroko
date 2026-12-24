import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import {
  DebtFilter,
  type ListStudentsInputType,
  type StudentPageType,
} from "@workspace/contract/student/student.schema";
import type {
  BillingPortType,
  LessonPortType,
  StudentRepositoryType,
} from "#src/module/student/application/port/student.port";
import { decodeCursor, toPage } from "#src/shared/pagination/keyset.cursor";

export class ListStudentsUseCase {
  constructor(
    private readonly students: StudentRepositoryType,
    private readonly lessons: LessonPortType,
    private readonly billing: BillingPortType,
  ) {}

  async execute(
    { workspace }: ScopeType,
    { cursor, limit, debt, ...filters }: ListStudentsInputType,
  ): Promise<StudentPageType> {
    const debts = new Map(
      (await this.billing.listDebts(workspace.userId)).map(({ studentId, amount, currency }) => [
        studentId,
        { amount, currency },
      ]),
    );
    const debtorIds = [...debts.keys()];
    const rows = await this.students.listByTutor({
      ...filters,
      tutorId: workspace.userId,
      onlyIds: debt === DebtFilter.With ? debtorIds : undefined,
      exceptIds: debt === DebtFilter.Without ? debtorIds : undefined,
      after: cursor === undefined ? undefined : decodeCursor(cursor),
      limit: limit + 1,
    });
    const { items, nextCursor } = toPage(rows, limit);
    const nextLessons = await this.lessons.findNextLessons(items.map(({ id }) => id));

    return {
      items: items.map((student) => ({
        ...student,
        nextLessonAt: nextLessons.get(student.id) ?? null,
        debt: debts.get(student.id) ?? null,
      })),
      nextCursor,
    };
  }
}
