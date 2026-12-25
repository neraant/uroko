import type { LessonDefaultsDtoType } from "@workspace/contract/lesson/lesson.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { TutorDefaultsPortType } from "#src/module/lesson/application/port/lesson.port";

const FALLBACK_DURATION_MINUTES = 60;

export class GetLessonDefaultsUseCase {
  constructor(private readonly getProfiles: () => TutorDefaultsPortType) {}

  async execute({ workspace }: ScopeType): Promise<LessonDefaultsDtoType> {
    const defaults = await this.getProfiles().findTutorDefaults(workspace.userId);
    const { lessonDurationMinutes = FALLBACK_DURATION_MINUTES, lessonPrice = null } = defaults ?? {};
    return {
      durationMinutes: lessonDurationMinutes,
      price: defaults && lessonPrice !== null ? { amount: lessonPrice, currency: defaults.currency } : null,
    };
  }
}
