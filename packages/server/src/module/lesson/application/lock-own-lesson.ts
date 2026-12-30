import type {
  LessonOutcomeRepositoryType,
  LessonStateType,
} from "#src/module/lesson/application/port/lesson-outcome.port";
import { LessonErrors } from "#src/module/lesson/domain/lesson.error";

export async function lockOwnLesson(
  lessons: Pick<LessonOutcomeRepositoryType, "findForUpdate">,
  tutorId: string,
  id: string,
): Promise<LessonStateType> {
  const lesson = await lessons.findForUpdate(id);
  if (lesson?.tutorId !== tutorId) {
    throw LessonErrors.notFound();
  }
  return lesson;
}
