import { LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import type { LessonSeriesRepositoryType } from "#src/module/lesson/application/port/lesson-series.port";
import type { EditableLessonType } from "#src/module/lesson/domain/lesson-series.entity";
import { LessonErrors } from "#src/module/lesson/domain/lesson.error";

export async function lockScheduledLesson(
  repository: Pick<LessonSeriesRepositoryType, "findLessonForUpdate">,
  tutorId: string,
  id: string,
): Promise<EditableLessonType> {
  const lesson = await repository.findLessonForUpdate(id);
  if (lesson?.tutorId !== tutorId) {
    throw LessonErrors.notFound();
  }
  if (lesson.status !== LessonStatus.Scheduled) {
    throw LessonErrors.notScheduled();
  }
  return lesson;
}
