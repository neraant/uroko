import type {
  LessonOutcomeContextType,
  LessonOutcomeRepositoryType,
  LessonOutcomeTransactionType,
} from "#src/module/lesson/application/port/lesson-outcome.port";
import type { LoggerType } from "#src/shared/log/app.logger";

type CompletionType = { ids: string[]; now: Date; actorId: string | null };

export async function completeEndedLessons(
  { lessons, publish }: LessonOutcomeContextType,
  { ids, now, actorId }: CompletionType,
): Promise<void> {
  for (const lessonId of await lessons.completeScheduledEnded(ids, now)) {
    await publish({ type: "lesson.completed", actorId, lessonId });
  }
}

export class CompleteLessonsUseCase {
  constructor(
    private readonly transaction: LessonOutcomeTransactionType,
    private readonly lessons: Pick<LessonOutcomeRepositoryType, "listEndedIds">,
    private readonly logger: Pick<LoggerType, "error">,
  ) {}

  async execute(now: Date): Promise<void> {
    for (const lessonId of await this.lessons.listEndedIds(now)) {
      try {
        await this.transaction((context) => completeEndedLessons(context, { ids: [lessonId], now, actorId: null }));
      } catch (err) {
        this.logger.error({ err, lessonId }, "lesson not completed");
      }
    }
  }
}
