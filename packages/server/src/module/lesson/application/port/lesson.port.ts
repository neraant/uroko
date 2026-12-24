import type { OverlapDtoType } from "@workspace/contract/lesson/lesson.schema";
import type { LessonParticipantType, LessonType } from "#src/module/lesson/domain/lesson.entity";

export type TimeRangeType = { startsAt: Date; endsAt: Date };

export type GroupLessonsQueryType = { groupId: string; after: Date };

export type LessonRepositoryType = {
  insert(lesson: LessonType): Promise<void>;
  findOverlaps(tutorId: string, range: TimeRangeType): Promise<OverlapDtoType[]>;
  listUpcomingOfGroupForUpdate(query: GroupLessonsQueryType): Promise<LessonType[]>;
  addParticipant(lessonIds: string[], participant: LessonParticipantType): Promise<void>;
  removeParticipant(lessonIds: string[], studentId: string): Promise<void>;
};
