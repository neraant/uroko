import { z } from "zod";
import { UserRole } from "#src/auth/auth.schema";
import { textSchema } from "#src/shared/text.schema";

export const MESSAGE_MAX_LENGTH = 4000;

export const ChatKind = { Direct: "direct", Group: "group" } as const;
export type ChatKindType = (typeof ChatKind)[keyof typeof ChatKind];

const positionSchema = z.number().int().min(0);

export const sendMessageInputSchema = z.object({
  id: z.uuid().describe("Chat"),
  messageId: z.uuid().describe("Created by the client: sending again with the same ID does not make a duplicate"),
  text: textSchema.min(1).max(MESSAGE_MAX_LENGTH),
});
export type SendMessageInputType = z.infer<typeof sendMessageInputSchema>;

export const listMessagesInputSchema = z.object({
  id: z.uuid(),
  before: z.coerce.number<number | string>().int().min(1).optional(),
  limit: z.coerce.number<number | string>().int().min(1).max(100).default(30),
});
export type ListMessagesInputType = z.infer<typeof listMessagesInputSchema>;

export const markChatReadInputSchema = z.object({ id: z.uuid(), position: positionSchema });
export type MarkChatReadInputType = z.infer<typeof markChatReadInputSchema>;

const messageAuthorSchema = z.union([
  z.object({ role: z.literal(UserRole.Admin) }),
  z.object({
    userId: z.string(),
    name: z.string(),
    role: z.enum([UserRole.Tutor, UserRole.Student]),
  }),
]);
export type MessageAuthorType = z.infer<typeof messageAuthorSchema>;

export const messageDtoSchema = z.object({
  id: z.uuid(),
  position: positionSchema,
  author: messageAuthorSchema.nullable().describe("Null when the author's account is deleted"),
  isOwn: z.boolean(),
  text: z.string(),
  createdAt: z.date(),
});
export type MessageDtoType = z.infer<typeof messageDtoSchema>;

export const messagePageSchema = z.object({
  items: z.array(messageDtoSchema),
  nextBefore: positionSchema.nullable(),
});
export type MessagePageType = z.infer<typeof messagePageSchema>;

const chatSchema = z.object({ id: z.uuid(), kind: z.enum(ChatKind), title: z.string() });

export const getChatInputSchema = z.object({ id: z.uuid() });
export type GetChatInputType = z.infer<typeof getChatInputSchema>;

export const chatDtoSchema = chatSchema.extend({
  readPosition: positionSchema.nullable().describe("Up to where the other side has read, only in a direct chat"),
  canWrite: z.boolean().describe("False for an archived student"),
});
export type ChatDtoType = z.infer<typeof chatDtoSchema>;

export const chatListItemDtoSchema = chatSchema.extend({
  lastMessage: messageDtoSchema.pick({ isOwn: true, text: true, createdAt: true }).nullable(),
  unreadCount: z.number().int().min(0),
});
export type ChatListItemDtoType = z.infer<typeof chatListItemDtoSchema>;

export const chatListDtoSchema = z.object({ items: z.array(chatListItemDtoSchema) });
export type ChatListDtoType = z.infer<typeof chatListDtoSchema>;
