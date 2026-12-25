import type {
  ChatAccessType,
  ChatRepositoryType,
  MessageWindowType,
} from "#src/module/chat/application/port/chat.port";
import type { ChatType } from "#src/module/chat/domain/chat.entity";

export async function canOpenChat(
  students: ChatAccessType,
  { chat, userId }: { chat: ChatType; userId: string },
): Promise<boolean> {
  if (chat.tutorId === userId) {
    return true;
  }
  const relation = await students.findStudentRelation({ tutorId: chat.tutorId, userId });
  if (!relation) {
    return false;
  }
  if (chat.studentId !== null) {
    return relation.id === chat.studentId;
  }
  return chat.groupId !== null && students.isGroupMember(chat.groupId, relation.id);
}

export async function canWrite(students: ChatAccessType, query: { chat: ChatType; userId: string }): Promise<boolean> {
  if (query.chat.tutorId === query.userId) {
    return true;
  }
  const relation = await students.findStudentRelation({ tutorId: query.chat.tutorId, userId: query.userId });
  return relation?.access === "active" && (await canOpenChat(students, query));
}

export async function openMemberChat(
  chats: Pick<ChatRepositoryType, "findForMember" | "lockForMember">,
  students: ChatAccessType,
  { chatId, userId, lock }: { chatId: string; userId: string; lock?: boolean },
): Promise<ChatType | null> {
  const chat = lock ? await chats.lockForMember(chatId, userId) : await chats.findForMember(chatId, userId);
  if (!chat || !(await canOpenChat(students, { chat, userId }))) {
    return null;
  }
  return chat;
}

export async function readMessageWindow(
  chats: Pick<ChatRepositoryType, "findMember">,
  students: Pick<ChatAccessType, "findStudentRelation">,
  { chat, userId }: { chat: ChatType; userId: string },
): Promise<MessageWindowType> {
  if (chat.tutorId === userId) {
    return {};
  }
  const member = await chats.findMember(chat.id, userId);
  const relation = await students.findStudentRelation({ tutorId: chat.tutorId, userId });
  return {
    since: chat.studentId === null ? undefined : member?.createdAt,
    until: chat.groupId !== null ? (relation?.archivedAt ?? undefined) : undefined,
  };
}
