import { type DatabaseType, type DbClientType, runAfterCommit, type TransactionType } from "@workspace/database/client";
import { ChatMembershipService } from "#src/module/chat/application/chat-membership.service";
import { ChatNotifier } from "#src/module/chat/application/chat.notifier";
import { GetChatUseCase } from "#src/module/chat/application/get-chat.use-case";
import { ListChatsUseCase } from "#src/module/chat/application/list-chats.use-case";
import { ListMessagesUseCase } from "#src/module/chat/application/list-messages.use-case";
import { MarkChatReadUseCase } from "#src/module/chat/application/mark-chat-read.use-case";
import type { ChatDirectoryType, ChatPeopleType } from "#src/module/chat/application/port/chat.port";
import { SendMessageUseCase } from "#src/module/chat/application/send-message.use-case";
import { ChatDrizzleRepository, createChatTransaction } from "#src/module/chat/infrastructure/chat.drizzle.repository";
import { ChatMembershipDrizzleRepository } from "#src/module/chat/infrastructure/chat-membership.drizzle.repository";
import { MessageDrizzleRepository } from "#src/module/chat/infrastructure/message.drizzle.repository";
import { createChatRouter } from "#src/module/chat/transport/chat.router";
import type { GroupApiType } from "#src/module/group/group.api";
import type { StudentApiType } from "#src/module/student/student.api";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";
import type { ServicesType } from "#src/shared/service/service.factory";

type ChatModuleDepsType = {
  db: DatabaseType;
  services: Pick<ServicesType, "realtime">;
  outbox: { bindTo: (client: DbClientType) => OutboxPortType };
  modules: () => {
    auth: { api: Pick<ChatDirectoryType, "findUsers"> };
    student: { api: StudentApiType };
    group: { api: GroupApiType };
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
    isActiveStudent: (relation) => isActiveStudent(modules().student.api, relation),
  };

  const transaction = createChatTransaction(db, (tx) => ({
    outbox: outbox.bindTo(tx),
    students: { isActiveStudent: (relation) => isActiveStudent(modules().student.api.bindTo(tx), relation) },
  }));

  function createMembership(tx: TransactionType): ChatMembershipService {
    const students = modules().student.api.bindTo(tx);
    const groups = modules().group.api.bindTo(tx);
    const people: ChatPeopleType = {
      findStudent: async (studentId) => {
        const student = await students.find(studentId);
        return student && { ...student, isConnected: student.access !== "disconnected" };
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

  const syncStudent = ({ studentId }: { studentId: string }, tx: TransactionType) =>
    createMembership(tx).syncStudent(studentId);

  return {
    api: {},
    router: createChatRouter({
      listChats: new ListChatsUseCase(chats, directory),
      getChat: new GetChatUseCase(chats, directory),
      listMessages: new ListMessagesUseCase({ chats, messages, directory }),
      sendMessage: new SendMessageUseCase(transaction, notifier),
      markChatRead: new MarkChatReadUseCase(chats, notifier),
    }),
    events: {
      "student.connected": syncStudent,
      "student.disconnected": syncStudent,
      "student.archived": syncStudent,
      "group.created": ({ groupId }, tx) => createMembership(tx).syncGroup(groupId),
      "group.memberAdded": syncStudent,
      "group.memberRemoved": syncStudent,
    },
    outbox: {},
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}

async function isActiveStudent(
  students: Pick<StudentApiType, "listOfUser">,
  { tutorId, userId }: { tutorId: string; userId: string },
): Promise<boolean> {
  const relations = await students.listOfUser(userId);
  return relations.some((relation) => relation.tutorId === tutorId && relation.access === "active");
}
