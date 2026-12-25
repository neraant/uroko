import type { CalendarLessonDtoType } from "@workspace/contract/lesson/calendar.schema";
import type { TimeRangeType } from "#src/module/lesson/application/port/lesson.port";

export type CalendarOwnerType = { tutorId: string } | { studentIds: string[] };

export type CalendarQueryType = TimeRangeType & {
  owner: CalendarOwnerType;
  studentId?: string;
  groupId?: string;
};

export type CalendarLessonType = Omit<CalendarLessonDtoType, "name" | "isGroup"> & {
  tutorId: string;
  studentId: string | null;
  groupId: string | null;
};

export type CalendarRepositoryType = {
  listLessons(query: CalendarQueryType): Promise<CalendarLessonType[]>;
};

export type CalendarModulesPortType = {
  users: { findWorkspace(userId: string): Promise<{ name: string } | null> };
  students: {
    listOfTutor(tutorId: string, ids: string[]): Promise<{ id: string; name: string }[]>;
    listOfUser(userId: string): Promise<{ id: string }[]>;
  };
  groups: { listNames(ids: string[]): Promise<Map<string, string>> };
};
