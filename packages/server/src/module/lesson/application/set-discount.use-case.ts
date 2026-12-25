import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  LessonDiscountTransactionType,
  ParticipantDiscountType,
} from "#src/module/lesson/application/port/lesson-discount.port";

type SetDiscountResultType = "saved" | "too_large" | "not_found";

export class SetDiscountUseCase {
  constructor(private readonly transaction: LessonDiscountTransactionType) {}

  async execute(
    { actor, workspace }: ScopeType,
    { lessonId, studentId, discount }: ParticipantDiscountType,
  ): Promise<SetDiscountResultType> {
    return this.transaction(async ({ lessons, publish }) => {
      const price = await lessons.lockLessonAndFindPrice({ tutorId: workspace.userId, lessonId, studentId });
      if (price === null) {
        return "not_found";
      }
      if (discount > price) {
        return "too_large";
      }

      await lessons.saveDiscount({ lessonId, studentId, discount });
      await publish({ type: "lesson.corrected", actorId: actor.userId, lessonId });
      return "saved";
    });
  }
}
