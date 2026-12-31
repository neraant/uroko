import type { LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import type { LessonSummaryType } from "#src/module/lesson/application/port/lesson.port";
import type { LessonDetailsType } from "#src/module/lesson/domain/lesson-access";

export type NextLessonType = { id: string; startsAt: Date };

export type UpcomingCountType = { individual: number; group: number };
export type AttendedLessonsQueryType = { studentIds: string[]; groupIds: string[]; now: Date };

export type StartingLessonType = LessonDetailsType & { createdAt: Date; lastEditedAt: Date };

export type StartRangeType = { after: Date; until: Date };

export type LessonAccessRepositoryType = {
  list(ids: string[]): Promise<LessonDetailsType[]>;
  listStarting(range: StartRangeType): Promise<StartingLessonType[]>;
  findNextStart(range: StartRangeType): Promise<Date | null>;
  listNotEndedIds(tutorId: string, now: Date): Promise<string[]>;
  countUpcoming(studentId: string, after: Date): Promise<UpcomingCountType>;
  listStatuses(tutorId: string): Promise<LessonStatusType[]>;
  listNext(studentIds: string[], after: Date): Promise<(NextLessonType & { studentId: string })[]>;
  findNextScheduled(query: AttendedLessonsQueryType): Promise<LessonSummaryType | null>;
};

export type LessonModulesPortType = {
  students: { listOfUser(userId: string): Promise<{ id: string; isArchived: boolean }[]> };
  groups: { listGroupIds(studentId: string): Promise<string[]> };
};
