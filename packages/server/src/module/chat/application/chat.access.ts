import type { ChatDirectoryType } from "#src/module/chat/application/port/chat.port";
import type { ChatType } from "#src/module/chat/domain/chat.entity";

export async function canWrite(
  students: Pick<ChatDirectoryType, "isActiveStudent">,
  { chat, userId }: { chat: ChatType; userId: string },
): Promise<boolean> {
  return chat.tutorId === userId || students.isActiveStudent({ tutorId: chat.tutorId, userId });
}
