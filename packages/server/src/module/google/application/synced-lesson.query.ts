import { LessonFormat, LessonStatus } from "@workspace/contract/lesson/lesson.schema";
import type { GoogleModulesPortType } from "#src/module/google/application/port/google.port";
import type { SyncedLessonType } from "#src/module/google/domain/lesson-event";

export class SyncedLessonQuery {
  constructor(private readonly getModules: () => GoogleModulesPortType) {}

  async find(lessonId: string): Promise<SyncedLessonType | null> {
    const { lessons, profiles } = this.getModules();
    const lesson = await lessons.find(lessonId);
    if (!lesson) {
      return null;
    }
    const { id, tutorId, topic, startsAt, endsAt, format, status, meetUrl } = lesson;
    const preferences = await profiles.findPreferences(tutorId);
    return {
      id,
      tutorId,
      topic,
      startsAt,
      endsAt,
      audienceName: await this.findAudienceName(lesson),
      timeZone: preferences?.timeZone ?? "UTC",
      meetUrl: format === LessonFormat.Meet ? meetUrl : null,
      isCancelled: status === LessonStatus.Cancelled,
    };
  }

  private async findAudienceName(lesson: {
    tutorId: string;
    studentId: string | null;
    groupId: string | null;
  }): Promise<string> {
    const { students, groups } = this.getModules();
    if (lesson.groupId !== null) {
      return (await groups.listNames([lesson.groupId])).get(lesson.groupId) ?? "";
    }
    const [student] = lesson.studentId ? await students.listOfTutor(lesson.tutorId, [lesson.studentId]) : [];
    return student?.name ?? "";
  }
}
