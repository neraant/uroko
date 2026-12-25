import type { WorkspaceType } from "@workspace/contract/shared/scope.schema";
import type { ChatType, MessageType } from "#src/module/chat/domain/chat.entity";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

export type ChatSummaryType = ChatType & {
  lastMessage: Pick<MessageType, "authorId" | "text" | "createdAt"> | null;
  unreadCount: number;
};

export type ChatStudentType = {
  id: string;
  tutorId: string;
  userId: string | null;
  isConnected: boolean;
  archivedAt: Date | null;
};

export type ChatPeopleType = {
  findStudent(studentId: string): Promise<ChatStudentType | null>;
  findGroup(groupId: string): Promise<{ tutorId: string; studentIds: string[] } | null>;
  listGroupIds(studentId: string): Promise<string[]>;
};

export type ChatMemberType = {
  userId: string;
  createdAt: Date;
  lastReadPosition: number;
};

export type MessageWindowType = {
  since?: Date;
  until?: Date;
};

export type ChatRepositoryType = {
  lockForMember(chatId: string, userId: string): Promise<ChatType | null>;
  findForMember(chatId: string, userId: string): Promise<ChatType | null>;
  findMember(chatId: string, userId: string): Promise<ChatMemberType | null>;
  listByMember(userId: string): Promise<ChatSummaryType[]>;
  summarizeForMember(chatId: string, userId: string, window: MessageWindowType): Promise<ChatSummaryType | null>;
  findOthersReadPosition(chatId: string, userId: string): Promise<number>;
  markRead(query: { chatId: string; userId: string; position: number } & MessageWindowType): Promise<boolean>;
  listMemberIds(chatId: string): Promise<string[]>;
};

export type NewMessageType = { id: string; chatId: string; authorId: string; text: string };

export type MessageRepositoryType = {
  insertOnce(message: NewMessageType): Promise<void>;
  findById(id: string): Promise<MessageType | null>;
  listByChat(query: { chatId: string; before?: number; limit: number } & MessageWindowType): Promise<MessageType[]>;
};

export type ChatStudentRelationType = {
  id: string;
  archivedAt: Date | null;
  access: "active" | "archived" | "disconnected";
};

export type ChatAccessType = Pick<ChatDirectoryType, "findStudentRelation" | "isGroupMember">;

export type ChatTransactionPortsType = {
  outbox: Pick<OutboxPortType, "rescheduleSweep">;
  students: ChatAccessType;
};

export type ChatTransactionType = <T>(
  work: (
    repos: {
      chats: ChatRepositoryType;
      messages: MessageRepositoryType;
    } & ChatTransactionPortsType,
  ) => Promise<T>,
) => Promise<T>;

export type ChatMembershipRepositoryType = {
  lockTutor(tutorId: string): Promise<void>;
  findChat(chatId: string): Promise<ChatType | null>;
  findDirectChat(studentId: string): Promise<string | null>;
  findGroupChat(groupId: string): Promise<string | null>;
  openDirectChat(owner: { tutorId: string; studentId: string }): Promise<string>;
  openGroupChat(owner: { tutorId: string; groupId: string }): Promise<string>;
  addMember(chatId: string, userId: string): Promise<void>;
  replaceMembers(chatId: string, userIds: string[]): Promise<void>;
  listMemberIds(chatId: string): Promise<string[]>;
  listChatIds(query: { tutorId: string; userId: string }): Promise<string[]>;
};

export type ChatDirectoryType = {
  findUsers(userIds: string[]): Promise<WorkspaceType[]>;
  findStudentNames(tutorId: string, studentIds: string[]): Promise<Map<string, string>>;
  findGroupNames(groupIds: string[]): Promise<Map<string, string>>;
  findStudentRelation(relation: { tutorId: string; userId: string }): Promise<ChatStudentRelationType | null>;
  isGroupMember(groupId: string, studentId: string): Promise<boolean>;
};
