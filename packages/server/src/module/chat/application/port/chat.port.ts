import type { MessageAuthorType } from "@workspace/contract/chat/chat.schema";
import type { ChatType, MessageType } from "#src/module/chat/domain/chat.entity";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

export type ChatSummaryType = ChatType & {
  lastMessage: Pick<MessageType, "authorId" | "text" | "createdAt"> | null;
  unreadCount: number;
};

/** Reads of other modules inside the transaction that has changed them. */
export type ChatPeopleType = {
  findStudent(studentId: string): Promise<{ tutorId: string; userId: string | null; isConnected: boolean } | null>;
  findGroup(groupId: string): Promise<{ tutorId: string; studentIds: string[] } | null>;
  listGroupIds(studentId: string): Promise<string[]>;
};

export type ChatRepositoryType = {
  /** Messages of one chat are saved one after another, so a reader never skips a message with a smaller position. */
  lockForMember(chatId: string, userId: string): Promise<ChatType | null>;
  findForMember(chatId: string, userId: string): Promise<ChatType | null>;
  listByMember(userId: string): Promise<ChatSummaryType[]>;
  /** The furthest position that anyone except this user has read. */
  findOthersReadPosition(chatId: string, userId: string): Promise<number>;
  /** Returns false when the user had already read up to this position. */
  markRead(query: { chatId: string; userId: string; position: number }): Promise<boolean>;
  listMemberIds(chatId: string): Promise<string[]>;
};

export type NewMessageType = { id: string; chatId: string; authorId: string; text: string };

export type MessageRepositoryType = {
  insertOnce(message: NewMessageType): Promise<void>;
  findById(id: string): Promise<MessageType | null>;
  listByChat(query: { chatId: string; before?: number; limit: number }): Promise<MessageType[]>;
};

/** Parts of other modules that must use the connection of our transaction. */
export type ChatTransactionPortsType = {
  outbox: Pick<OutboxPortType, "rescheduleSweep">;
  students: Pick<ChatDirectoryType, "isActiveStudent">;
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
  /** Makes parallel changes of one student wait, otherwise each could miss what the other has saved. */
  lockStudent(studentId: string): Promise<void>;
  openDirectChat(owner: { tutorId: string; studentId: string }): Promise<string>;
  openGroupChat(owner: { tutorId: string; groupId: string }): Promise<string>;
  /** A new member starts with the whole history marked as read. */
  addMember(chatId: string, userId: string): Promise<void>;
  /** Removes the user from the tutor's chats that are not in the list. */
  keepOnly(query: { tutorId: string; userId: string; chatIds: string[] }): Promise<void>;
};

/** Reads of other modules. The names are by ID. */
export type ChatDirectoryType = {
  findUsers(userIds: string[]): Promise<MessageAuthorType[]>;
  findStudentNames(tutorId: string, studentIds: string[]): Promise<Map<string, string>>;
  findGroupNames(groupIds: string[]): Promise<Map<string, string>>;
  isActiveStudent(relation: { tutorId: string; userId: string }): Promise<boolean>;
};
