import type { LessonDetailsType } from "#src/module/lesson/domain/lesson-access";

export type NextLessonType = { id: string; startsAt: Date };

export type LessonAccessRepositoryType = {
  find(id: string): Promise<LessonDetailsType | null>;
  listUpcomingIds(tutorId: string, now: Date): Promise<string[]>;
  listNext(studentIds: string[], after: Date): Promise<(NextLessonType & { studentId: string })[]>;
};

export type LessonModulesPortType = {
  students: { listOfUser(userId: string): Promise<{ id: string; isArchived: boolean }[]> };
  groups: { isMember(groupId: string, studentId: string): Promise<boolean> };
};
