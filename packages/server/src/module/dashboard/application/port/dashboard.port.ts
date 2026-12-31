import type { LessonStatusType } from "@workspace/contract/lesson/lesson.schema";

export type DashboardModulesPortType = {
  students: {
    listOfTutorWithAnyAccess(
      tutorId: string,
    ): Promise<{ id: string; userId: string | null; access: "active" | "archived" | "disconnected" }[]>;
  };
  lessons: { listStatuses(tutorId: string): Promise<LessonStatusType[]> };
  invitations: { hasInvited(tutorId: string): Promise<boolean> };
};
