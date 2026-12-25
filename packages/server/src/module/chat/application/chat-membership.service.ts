import type { ChatMembershipRepositoryType, ChatPeopleType } from "#src/module/chat/application/port/chat.port";

type ChatMembershipDepsType = {
  memberships: ChatMembershipRepositoryType;
  people: ChatPeopleType;
  notifyLater: (userIds: string[]) => Promise<void>;
};

export class ChatMembershipService {
  constructor(private readonly deps: ChatMembershipDepsType) {}

  async syncGroup(groupId: string): Promise<void> {
    const group = await this.deps.people.findGroup(groupId);
    if (!group) {
      return;
    }
    await this.openGroupChat(group.tutorId, groupId);
    for (const studentId of group.studentIds) {
      await this.syncStudent(studentId);
    }
    await this.deps.notifyLater([group.tutorId]);
  }

  async syncStudent(studentId: string): Promise<void> {
    const { memberships, people, notifyLater } = this.deps;
    await memberships.lockStudent(studentId);
    const student = await people.findStudent(studentId);
    if (!student || student.userId === null) {
      return;
    }

    const { tutorId, userId, isConnected } = student;
    const chatIds = isConnected ? await this.openChats(tutorId, studentId) : [];
    await memberships.keepOnly({ tutorId, userId, chatIds });
    for (const chatId of chatIds) {
      await memberships.addMember(chatId, userId);
    }
    await notifyLater([tutorId, userId]);
  }

  private async openChats(tutorId: string, studentId: string): Promise<string[]> {
    const { memberships, people } = this.deps;
    const directChatId = await memberships.openDirectChat({ tutorId, studentId });
    await memberships.addMember(directChatId, tutorId);

    const chatIds = [directChatId];
    for (const groupId of await people.listGroupIds(studentId)) {
      chatIds.push(await this.openGroupChat(tutorId, groupId));
    }
    return chatIds;
  }

  private async openGroupChat(tutorId: string, groupId: string): Promise<string> {
    const chatId = await this.deps.memberships.openGroupChat({ tutorId, groupId });
    await this.deps.memberships.addMember(chatId, tutorId);
    return chatId;
  }
}
