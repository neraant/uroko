import { z } from "zod";
import { textSchema } from "#src/shared/text.schema";

const positionSchema = z.number().int().min(0);

export const sendMessageInputSchema = z.object({
  id: z.uuid().describe("Chat"),
  messageId: z.uuid().describe("Created by the client: sending again with the same ID does not make a duplicate"),
  text: textSchema.min(1).max(4000),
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

export const messageDtoSchema = z.object({
  id: z.uuid(),
  position: positionSchema,
  authorId: z.string().nullable().describe("Null when the author's account is deleted"),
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
