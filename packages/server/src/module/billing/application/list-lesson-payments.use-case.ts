import type { LessonPaymentsInputType, LessonPaymentType } from "@workspace/contract/billing/account.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  AccountRepositoryType,
  AccountStudentPortType,
  LessonPortType,
} from "#src/module/billing/application/port/account.port";
import { coverCharges } from "#src/module/billing/domain/balance.policy";
import { PaymentErrors } from "#src/module/billing/domain/payment.error";

export class ListLessonPaymentsUseCase {
  constructor(
    private readonly accounts: AccountRepositoryType,
    private readonly students: AccountStudentPortType,
    private readonly lessons: LessonPortType,
  ) {}

  async execute(scope: ScopeType, { id: lessonId }: LessonPaymentsInputType): Promise<LessonPaymentType[]> {
    const opened = await this.lessons.open(scope, lessonId);
    if (!opened) {
      throw PaymentErrors.lessonNotFound();
    }

    const { lesson, studentId } = opened;
    const studentIds = studentId ? [studentId] : lesson.participants.map((participant) => participant.studentId);
    const [students, charges, paid] = await Promise.all([
      this.students.listOfTutor(lesson.tutorId, studentIds),
      this.accounts.listCharges(studentIds),
      this.accounts.sumPayments(studentIds),
    ]);

    return students.flatMap(({ id, name }) => {
      const ownCharges = charges.filter((charge) => charge.studentId === id);
      return coverCharges(ownCharges, paid.get(id) ?? 0)
        .filter((charge) => charge.lessonId === lessonId)
        .map(({ due, covered, state, currency }) => ({
          studentId: id,
          studentName: name,
          due,
          covered,
          state,
          currency,
        }));
    });
  }
}
