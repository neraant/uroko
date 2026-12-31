import { type DatabaseType, type DbClientType, runAfterCommit, type TransactionType } from "@workspace/database/client";
import { ChatMembershipService } from "#src/module/chat/application/chat-membership.service";
import { ChatNotifier } from "#src/module/chat/application/chat.notifier";
import { GetChatUseCase } from "#src/module/chat/application/get-chat.use-case";
import { GetLessonChatUseCase } from "#src/module/chat/application/get-lesson-chat.use-case";
import { ListChatsUseCase } from "#src/module/chat/application/list-chats.use-case";
import { ListMaterialsUseCase } from "#src/module/chat/application/list-materials.use-case";
import { ListMessagesUseCase } from "#src/module/chat/application/list-messages.use-case";
import { MarkChatReadUseCase } from "#src/module/chat/application/mark-chat-read.use-case";
import { canOpenMessageFile } from "#src/module/chat/application/message-file.access";
import type {
  ChatAccessType,
  ChatDirectoryType,
  ChatFilesType,
  ChatLessonPortType,
  ChatPeopleType,
  ChatStudentRelationType,
} from "#src/module/chat/application/port/chat.port";
import { SendMessageUseCase } from "#src/module/chat/application/send-message.use-case";
import { UnreadQuery } from "#src/module/chat/application/unread.query";
import { ChatDrizzleRepository, createChatTransaction } from "#src/module/chat/infrastructure/chat.drizzle.repository";
import { ChatMembershipDrizzleRepository } from "#src/module/chat/infrastructure/chat-membership.drizzle.repository";
import { MessageDrizzleRepository } from "#src/module/chat/infrastructure/message.drizzle.repository";
import { UnreadDrizzleRepository } from "#src/module/chat/infrastructure/unread.drizzle.repository";
import { createChatRouter } from "#src/module/chat/transport/chat.router";
import type { GroupApiType } from "#src/module/group/group.api";
import type { StudentApiType } from "#src/module/student/student.api";
import type { AppEventType } from "#src/shared/event/app.event";
import type { FilePortType } from "#src/shared/file/file.port";
import { countMessagesOfTutor } from "#src/module/chat/infrastructure/chat-loss.query";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";
import type { ServicesType } from "#src/shared/service/service.factory";

export type ChatApiType = { unread: Pick<UnreadQuery, "listUncheckedMessages" | "keepVisible" | "listChats"> };

type ChatModuleDepsType = {
  db: DatabaseType;
  services: Pick<ServicesType, "realtime">;
  outbox: { bindTo: (client: DbClientType) => OutboxPortType };
  modules: () => {
    auth: { api: Pick<ChatDirectoryType, "findUsers"> };
    student: { api: StudentApiType };
    group: { api: GroupApiType };
    lesson: { api: ChatLessonPortType };
    file: { api: { bindTo: (client: TransactionType) => FilePortType } };
  };
};

export function createChatModule({ db, services, outbox, modules }: ChatModuleDepsType) {
  const chats = new ChatDrizzleRepository(db);
  const messages = new MessageDrizzleRepository(db);
  const notifier = new ChatNotifier(chats, services.realtime);

  const directory: ChatDirectoryType = {
    findUsers: (userIds) => modules().auth.api.findUsers(userIds),
    findStudentNames: async (tutorId, studentIds) => {
      const students = await modules().student.api.listOfTutor(tutorId, studentIds);
      return new Map(students.map(({ id, name }) => [id, name]));
    },
    findGroupNames: (groupIds) => modules().group.api.listNames(groupIds),
    findStudentRelation: (relation) => findStudentRelation(modules().student.api, relation),
    isGroupMember: (groupId, studentId) => modules().group.api.isMember(groupId, studentId),
  };

  const api: ChatApiType = { unread: new UnreadQuery(chats, new UnreadDrizzleRepository(db), directory) };

  const files: ChatFilesType = {
    listFiles: (type, ids) => db.transaction((tx) => modules().file.api.bindTo(tx).listFiles(type, ids)),
  };

  const transaction = createChatTransaction(db, (tx) => ({
    files: modules().file.api.bindTo(tx),
    outbox: outbox.bindTo(tx),
    students: chatAccess(tx),
  }));

  function chatAccess(tx?: TransactionType): ChatAccessType {
    const students = tx ? modules().student.api.bindTo(tx) : modules().student.api;
    const groups = tx ? modules().group.api.bindTo(tx) : modules().group.api;
    return {
      findStudentRelation: (relation) => findStudentRelation(students, relation),
      isGroupMember: (groupId, studentId) => groups.isMember(groupId, studentId),
    };
  }

  function createMembership(tx: TransactionType): ChatMembershipService {
    const students = modules().student.api.bindTo(tx);
    const groups = modules().group.api.bindTo(tx);
    const people: ChatPeopleType = {
      findStudent: async (studentId) => {
        const student = await students.find(studentId);
        return (
          student && {
            id: student.id,
            tutorId: student.tutorId,
            userId: student.userId,
            isConnected: student.access !== "disconnected",
            archivedAt: student.archivedAt,
          }
        );
      },
      findGroup: async (groupId) => {
        const group = await groups.find(groupId);
        return group && { tutorId: group.tutorId, studentIds: group.members.map(({ studentId }) => studentId) };
      },
      listGroupIds: (studentId) => groups.listGroupIds(studentId),
    };

    return new ChatMembershipService({
      memberships: new ChatMembershipDrizzleRepository(tx),
      people,
      notifyLater: async (userIds) => {
        for (const userId of userIds) {
          await runAfterCommit(tx, `chat:${userId}`, () => notifier.notifyUsers([userId]));
        }
      },
    });
  }

  const syncStudent = (
    {
      studentId,
    }: AppEventType<
      | "student.connected"
      | "student.disconnected"
      | "student.archived"
      | "student.restored"
      | "group.memberAdded"
      | "group.memberRemoved"
    >,
    tx: TransactionType,
  ) => createMembership(tx).syncStudent(studentId);

  return {
    api,
    router: createChatRouter({
      listChats: new ListChatsUseCase(chats, directory, files),
      getChat: new GetChatUseCase(chats, directory),
      getLessonChat: new GetLessonChatUseCase(chats, { open: (scope, id) => modules().lesson.api.open(scope, id) }),
      listMessages: new ListMessagesUseCase({ chats, messages, directory, files }),
      listMaterials: new ListMaterialsUseCase({ chats, messages, directory, files }),
      sendMessage: new SendMessageUseCase(transaction, notifier),
      markChatRead: new MarkChatReadUseCase(chats, directory, notifier),
    }),
    events: {
      "student.connected": syncStudent,
      "student.disconnected": syncStudent,
      "student.archived": syncStudent,
      "student.restored": syncStudent,
      "group.created": ({ groupId }: AppEventType<"group.created">, tx) => createMembership(tx).syncGroup(groupId),
      "group.memberAdded": syncStudent,
      "group.memberRemoved": syncStudent,
    },
    outbox: {},
    sweep: [],
    fileAccess: {
      message: (scope, id, tx) =>
        canOpenMessageFile(
          {
            chats: new ChatDrizzleRepository(tx),
            messages: new MessageDrizzleRepository(tx),
            students: chatAccess(tx),
          },
          scope,
          id,
        ),
    },
    channels: {},
    deletion: [
      {
        countLosses: async (userId) => ({ messages: await countMessagesOfTutor(db, userId) }),
      },
    ],
  } satisfies AppModuleType<TransactionType>;
}

async function findStudentRelation(
  students: Pick<StudentApiType, "listOfUser">,
  { tutorId, userId }: { tutorId: string; userId: string },
): Promise<ChatStudentRelationType | null> {
  const relations = await students.listOfUser(userId);
  const relation = relations.find((candidate) => candidate.tutorId === tutorId);
  return relation ? { id: relation.id, archivedAt: relation.archivedAt, access: relation.access } : null;
}
