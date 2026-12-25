import type { LessonRepositoryType } from "#src/module/lesson/application/port/lesson.port";
import { assertFitsFormat, type LessonMemberType, type MoneyType } from "#src/module/lesson/domain/lesson.entity";

type GroupPortType = {
  find(
    id: string,
  ): Promise<{ lessonPrice: number; currency: MoneyType["currency"]; members: LessonMemberType[] } | null>;
};

export class SyncGroupMembersUseCase {
  constructor(
    private readonly lessons: LessonRepositoryType,
    private readonly groups: GroupPortType,
  ) {}

  async addMember(groupId: string, studentId: string): Promise<void> {
    const upcoming = await this.lockUpcoming(groupId);
    const group = await this.groups.find(groupId);
    const member = group?.members.find((candidate) => candidate.studentId === studentId);
    if (!group || !member) {
      return;
    }

    const joined = upcoming.filter(
      ({ participants }) => !participants.some((participant) => participant.studentId === studentId),
    );
    for (const { format, participants } of joined) {
      assertFitsFormat(format, participants.length + 1);
    }
    const price = member.personalPrice ?? { price: group.lessonPrice, currency: group.currency };
    await this.lessons.addParticipant(
      joined.map(({ id }) => id),
      { studentId, ...price },
    );
  }

  async removeMember(groupId: string, studentId: string): Promise<void> {
    const upcoming = await this.lockUpcoming(groupId);
    await this.lessons.removeParticipant(
      upcoming.map(({ id }) => id),
      studentId,
    );
  }

  private async lockUpcoming(groupId: string) {
    await this.lessons.lockGroup(groupId);
    return this.lessons.listUpcomingOfGroupForUpdate({ groupId, after: new Date() });
  }
}
