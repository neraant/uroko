import { z } from "zod";
import { UserRole } from "#src/auth/auth.schema";
import { fileDtoSchema } from "#src/file/file.schema";
import { textSchema } from "#src/shared/text.schema";

export const MESSAGE_MAX_LENGTH = 4000;
export const MESSAGE_FILES_MAX = 10;

export const ChatKind = { Direct: "direct", Group: "group" } as const;
export type ChatKindType = (typeof ChatKind)[keyof typeof ChatKind];

const positionSchema = z.number().int().min(0);

export const messageTextSchema = textSchema.max(MESSAGE_MAX_LENGTH);

export const sendMessageInputSchema = z
  .object({
    id: z.uuid().describe("Chat"),
    messageId: z.uuid().describe("Created by the client: sending again with the same ID does not make a duplicate"),
    text: messageTextSchema.describe("May be empty when there are files"),
    fileIds: z.array(z.uuid()).max(MESSAGE_FILES_MAX).default([]),
  })
  .refine(({ text, fileIds }) => text !== "" || fileIds.length > 0, { path: ["text"] });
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
  files: z.array(fileDtoSchema),
  createdAt: z.date(),
});
export type MessageDtoType = z.infer<typeof messageDtoSchema>;

export const messagePageSchema = z.object({
  items: z.array(messageDtoSchema),
  nextBefore: positionSchema.nullable(),
});
export type MessagePageType = z.infer<typeof messagePageSchema>;

export const materialsDtoSchema = messageDtoSchema.omit({ text: true }).extend({ links: z.array(z.string()) });
export type MaterialsDtoType = z.infer<typeof materialsDtoSchema>;

export const materialsPageSchema = z.object({
  items: z.array(materialsDtoSchema),
  nextBefore: positionSchema.nullable(),
});
export type MaterialsPageType = z.infer<typeof materialsPageSchema>;

const chatSchema = z.object({ id: z.uuid(), kind: z.enum(ChatKind), title: z.string() });

export const getChatInputSchema = z.object({ id: z.uuid() });
export type GetChatInputType = z.infer<typeof getChatInputSchema>;

export const lessonChatInputSchema = z.object({ id: z.uuid().describe("Lesson") });
export type LessonChatInputType = z.infer<typeof lessonChatInputSchema>;

export const lessonChatDtoSchema = z.object({
  chatId: z.uuid().nullable().describe("Null while the student of the lesson has no account"),
});
export type LessonChatDtoType = z.infer<typeof lessonChatDtoSchema>;

export const chatDtoSchema = chatSchema.extend({
  readPosition: positionSchema.nullable().describe("Up to where the other side has read, only in a direct chat"),
  canWrite: z.boolean().describe("False for an archived student"),
});
export type ChatDtoType = z.infer<typeof chatDtoSchema>;

export const chatListItemDtoSchema = chatSchema.extend({
  lastMessage: messageDtoSchema
    .pick({ isOwn: true, text: true, createdAt: true })
    .extend({ fileNames: z.array(z.string()) })
    .nullable(),
  tutorName: z.string().nullable().describe("Null in the tutor's own list"),
  unreadCount: z.number().int().min(0),
});
export type ChatListItemDtoType = z.infer<typeof chatListItemDtoSchema>;

export const chatListDtoSchema = z.object({ items: z.array(chatListItemDtoSchema) });
export type ChatListDtoType = z.infer<typeof chatListDtoSchema>;
