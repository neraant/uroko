import type { LessonRepositoryType } from "#src/module/lesson/application/port/lesson.port";
import { assertFitsFormat, type LessonParticipantType } from "#src/module/lesson/domain/lesson.entity";

export class SyncGroupMembersUseCase {
  constructor(private readonly lessons: LessonRepositoryType) {}

  async addMember(groupId: string, member: LessonParticipantType): Promise<void> {
    const upcoming = await this.lessons.listUpcomingOfGroupForUpdate({ groupId, after: new Date() });
    const joined = upcoming.filter(
      ({ participants }) => !participants.some(({ studentId }) => studentId === member.studentId),
    );
    for (const { format, participants } of joined) {
      assertFitsFormat(format, participants.length + 1);
    }
    await this.lessons.addParticipant(
      joined.map(({ id }) => id),
      member,
    );
  }

  async removeMember(groupId: string, studentId: string): Promise<void> {
    const upcoming = await this.lessons.listUpcomingOfGroupForUpdate({ groupId, after: new Date() });
    await this.lessons.removeParticipant(
      upcoming.map(({ id }) => id),
      studentId,
    );
  }
}
