import type { ScopeType, WorkspaceType } from "@workspace/contract/shared/scope.schema";
import type { ChatType, MessageType, MessageWindowType } from "#src/module/chat/domain/chat.entity";
import type { FilePortType } from "#src/shared/file/file.port";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

export type ChatSummaryType = ChatType & {
  lastMessage: Pick<MessageType, "id" | "authorId" | "text" | "createdAt"> | null;
  unreadCount: number;
};

export type ChatStudentType = {
  id: string;
  tutorId: string;
  userId: string | null;
  isConnected: boolean;
  archivedAt: Date | null;
};

export type ChatLessonPortType = {
  open(
    scope: Pick<ScopeType, "workspace">,
    id: string,
  ): Promise<{ lesson: { studentId: string | null; groupId: string | null } } | null>;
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

export type ChatRepositoryType = {
  lockForMember(chatId: string, userId: string): Promise<ChatType | null>;
  findForMember(chatId: string, userId: string): Promise<ChatType | null>;
  findIdForMember(owner: { studentId: string | null; groupId: string | null }, userId: string): Promise<string | null>;
  findMember(chatId: string, userId: string): Promise<ChatMemberType | null>;
  listByMember(userId: string): Promise<ChatSummaryType[]>;
  summarizeForMember(chatId: string, userId: string, window: MessageWindowType): Promise<ChatSummaryType | null>;
  findOthersReadPosition(chatId: string, userId: string): Promise<number>;
  markRead(query: { chatId: string; userId: string; position: number } & MessageWindowType): Promise<boolean>;
  listMemberIds(chatId: string): Promise<string[]>;
};

export type UnreadMessageType = Pick<MessageType, "id" | "chatId" | "createdAt"> & { userId: string };

export type SentRangeType = { after: Date; until: Date };

export type UnreadRepositoryType = {
  listUnread(range: SentRangeType): Promise<UnreadMessageType[]>;
};

export type NewMessageType = { id: string; chatId: string; authorId: string; text: string };

export type ListMessagesQueryType = {
  chatId: string;
  before?: number;
  limit: number;
  hasMaterials?: boolean;
} & MessageWindowType;

export type MessageRepositoryType = {
  insertIfNew(message: NewMessageType): Promise<boolean>;
  addLinks(messageId: string, links: string[]): Promise<void>;
  listLinks(messageIds: string[]): Promise<Map<string, string[]>>;
  findById(id: string): Promise<MessageType | null>;
  listByChat(query: ListMessagesQueryType): Promise<MessageType[]>;
};

export type ChatStudentRelationType = {
  id: string;
  archivedAt: Date | null;
  access: "active" | "archived" | "disconnected";
};

export type ChatAccessType = Pick<ChatDirectoryType, "findStudentRelation" | "isGroupMember">;

export type ChatFilesType = Pick<FilePortType, "listFiles">;

export type ChatTransactionPortsType = {
  files: Pick<FilePortType, "listFiles" | "replaceFiles">;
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
