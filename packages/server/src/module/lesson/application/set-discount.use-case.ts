import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  LessonDiscountTransactionType,
  ParticipantDiscountType,
} from "#src/module/lesson/application/port/lesson-discount.port";

export class SetDiscountUseCase {
  constructor(private readonly transaction: LessonDiscountTransactionType) {}

  async execute({ actor, workspace }: ScopeType, discount: ParticipantDiscountType): Promise<boolean> {
    const { lessonId } = discount;
    return this.transaction(async ({ lessons, publish }) => {
      const isSaved = (await lessons.lockOfTutor(lessonId, workspace.userId)) && (await lessons.saveDiscount(discount));
      if (isSaved) {
        await publish({ type: "lesson.corrected", actorId: actor.userId, lessonId });
      }
      return isSaved;
    });
  }
}
