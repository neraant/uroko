import { implement } from "@orpc/server";
import { chatContract } from "@workspace/contract/chat/chat.contract";
import type { GetChatUseCase } from "#src/module/chat/application/get-chat.use-case";
import type { GetLessonChatUseCase } from "#src/module/chat/application/get-lesson-chat.use-case";
import type { ListChatsUseCase } from "#src/module/chat/application/list-chats.use-case";
import type { ListMaterialsUseCase } from "#src/module/chat/application/list-materials.use-case";
import type { ListMessagesUseCase } from "#src/module/chat/application/list-messages.use-case";
import type { MarkChatReadUseCase } from "#src/module/chat/application/mark-chat-read.use-case";
import type { SendMessageUseCase } from "#src/module/chat/application/send-message.use-case";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(chatContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

type ChatRouterDepsType = {
  listChats: ListChatsUseCase;
  getChat: GetChatUseCase;
  getLessonChat: GetLessonChatUseCase;
  listMessages: ListMessagesUseCase;
  listMaterials: ListMaterialsUseCase;
  sendMessage: SendMessageUseCase;
  markChatRead: MarkChatReadUseCase;
};

export function createChatRouter({
  listChats,
  getChat,
  getLessonChat,
  listMessages,
  listMaterials,
  sendMessage,
  markChatRead,
}: ChatRouterDepsType) {
  return os.router({
    list: os.list.handler(({ context }) => listChats.execute(context.scope)),
    get: os.get.handler(({ input, context }) => getChat.execute(context.scope, input)),
    ofLesson: os.ofLesson.handler(({ input, context }) => getLessonChat.execute(context.scope, input)),
    messages: os.messages.handler(({ input, context }) => listMessages.execute(context.scope, input)),
    materials: os.materials.handler(({ input, context }) => listMaterials.execute(context.scope, input)),
    send: os.send.handler(({ input, context }) => sendMessage.execute(context.scope, input)),
    markRead: os.markRead.handler(({ input, context }) => markChatRead.execute(context.scope, input)),
  });
}
