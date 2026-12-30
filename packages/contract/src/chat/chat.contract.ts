import {
  chatDtoSchema,
  chatListDtoSchema,
  getChatInputSchema,
  listMessagesInputSchema,
  markChatReadInputSchema,
  materialsPageSchema,
  messageDtoSchema,
  messagePageSchema,
  sendMessageInputSchema,
} from "#src/chat/chat.schema";
import { oc } from "#src/shared/base.contract";

export const chatContract = {
  list: oc
    .route({ method: "GET", path: "/chats", summary: "List your chats, latest message first", tags: ["Chat"] })
    .output(chatListDtoSchema),
  get: oc
    .route({ method: "GET", path: "/chats/{id}", summary: "Get a chat", tags: ["Chat"] })
    .input(getChatInputSchema)
    .output(chatDtoSchema),
  messages: oc
    .route({
      method: "GET",
      path: "/chats/{id}/messages",
      summary: "List messages of a chat, newest first",
      tags: ["Chat"],
    })
    .input(listMessagesInputSchema)
    .output(messagePageSchema),
  materials: oc
    .route({
      method: "GET",
      path: "/chats/{id}/materials",
      summary: "List messages of a chat that have files or links, newest first",
      tags: ["Chat"],
    })
    .input(listMessagesInputSchema)
    .output(materialsPageSchema),
  send: oc
    .route({
      method: "POST",
      path: "/chats/{id}/messages",
      successStatus: 201,
      summary: "Send a message, repeating with the same ID is safe",
      tags: ["Chat"],
    })
    .input(sendMessageInputSchema)
    .output(messageDtoSchema),
  markRead: oc
    .route({
      method: "POST",
      path: "/chats/{id}/read",
      successStatus: 204,
      summary: "Mark messages as read up to a position",
      tags: ["Chat"],
    })
    .input(markChatReadInputSchema),
};
