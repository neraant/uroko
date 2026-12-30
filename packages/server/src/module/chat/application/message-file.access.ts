import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { openMemberChat, readMessageWindow } from "#src/module/chat/application/chat.access";
import type {
  ChatAccessType,
  ChatRepositoryType,
  MessageRepositoryType,
} from "#src/module/chat/application/port/chat.port";
import { isInWindow } from "#src/module/chat/domain/chat.entity";

type MessageFileAccessDepsType = {
  chats: ChatRepositoryType;
  messages: MessageRepositoryType;
  students: ChatAccessType;
};

export async function canOpenMessageFile(
  { chats, messages, students }: MessageFileAccessDepsType,
  { workspace: { userId } }: ScopeType,
  messageId: string,
): Promise<boolean> {
  const message = await messages.findById(messageId);
  const chat = message && (await openMemberChat(chats, students, { chatId: message.chatId, userId }));
  return (
    chat !== null && message !== null && isInWindow(message, await readMessageWindow(chats, students, { chat, userId }))
  );
}
