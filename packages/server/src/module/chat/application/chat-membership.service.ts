import type {
  ChatMembershipRepositoryType,
  ChatPeopleType,
  ChatStudentType,
} from "#src/module/chat/application/port/chat.port";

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
    await this.deps.memberships.lockTutor(group.tutorId);
    await this.openGroupChat(group.tutorId, groupId);
    for (const studentId of group.studentIds) {
      await this.syncStudent(studentId);
    }
    await this.deps.notifyLater([group.tutorId]);
  }

  async syncStudent(studentId: string): Promise<void> {
    const found = await this.deps.people.findStudent(studentId);
    if (!found) {
      return;
    }
    await this.deps.memberships.lockTutor(found.tutorId);
    const student = await this.deps.people.findStudent(studentId);
    if (!student) {
      return;
    }

    const chatIds = await this.chatsOfStudent(student);
    if (student.userId !== null) {
      for (const chatId of await this.deps.memberships.listChatIds({
        tutorId: student.tutorId,
        userId: student.userId,
      })) {
        if (!chatIds.includes(chatId)) {
          chatIds.push(chatId);
        }
      }
    }
    const notified = new Set<string>([student.tutorId]);
    for (const chatId of chatIds) {
      for (const userId of await this.deps.memberships.listMemberIds(chatId)) {
        notified.add(userId);
      }
      if (student.userId === null || student.isConnected) {
        await this.replaceChatMembers(chatId);
      }
      for (const userId of await this.deps.memberships.listMemberIds(chatId)) {
        notified.add(userId);
      }
    }
    await this.deps.notifyLater([...notified]);
  }

  private async chatsOfStudent(student: ChatStudentType): Promise<string[]> {
    const { memberships, people } = this.deps;
    const chatIds: string[] = [];
    if (student.isConnected && student.userId !== null) {
      chatIds.push(...(await this.openChats(student.tutorId, student.id)));
      return chatIds;
    }

    const directChatId = await memberships.findDirectChat(student.id);
    if (directChatId) {
      chatIds.push(directChatId);
    }
    for (const groupId of await people.listGroupIds(student.id)) {
      const groupChatId = await memberships.findGroupChat(groupId);
      if (groupChatId) {
        chatIds.push(groupChatId);
      }
    }
    return chatIds;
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

  private async replaceChatMembers(chatId: string): Promise<void> {
    const chat = await this.deps.memberships.findChat(chatId);
    if (!chat) {
      return;
    }
    const userIds = [chat.tutorId];
    if (chat.studentId !== null) {
      const student = await this.deps.people.findStudent(chat.studentId);
      if (student?.isConnected && student.userId !== null) {
        userIds.push(student.userId);
      }
    }
    if (chat.groupId !== null) {
      const group = await this.deps.people.findGroup(chat.groupId);
      for (const studentId of group?.studentIds ?? []) {
        const student = await this.deps.people.findStudent(studentId);
        if (student?.isConnected && student.userId !== null) {
          userIds.push(student.userId);
        }
      }
    }
    await this.deps.memberships.replaceMembers(chatId, userIds);
  }
}
