import type { ListMessagesInputType } from "@workspace/contract/chat/chat.schema";
import type { FileDtoType } from "@workspace/contract/file/file.schema";
import type { ScopeType, WorkspaceType } from "@workspace/contract/shared/scope.schema";
import { openMemberChat, readMessageWindow } from "#src/module/chat/application/chat.access";
import type {
  ChatDirectoryType,
  ChatFilesType,
  ChatRepositoryType,
  MessageRepositoryType,
} from "#src/module/chat/application/port/chat.port";
import type { MessageType } from "#src/module/chat/domain/chat.entity";
import { ChatErrors } from "#src/module/chat/domain/chat.error";
import { FileTarget } from "#src/shared/file/file.port";

export type MessagePageDepsType = {
  chats: ChatRepositoryType;
  messages: MessageRepositoryType;
  directory: ChatDirectoryType;
  files: ChatFilesType;
};

type MessageRowType = { message: MessageType; author: WorkspaceType | undefined; files: FileDtoType[] };

export async function readMessagePage(
  { chats, messages, directory, files }: MessagePageDepsType,
  { workspace }: ScopeType,
  { id: chatId, before, limit, hasMaterials }: ListMessagesInputType & { hasMaterials?: boolean },
): Promise<{ rows: MessageRowType[]; nextBefore: number | null }> {
  const chat = await openMemberChat(chats, directory, { chatId, userId: workspace.userId });
  if (!chat) {
    throw ChatErrors.notFound();
  }

  const window = await readMessageWindow(chats, directory, { chat, userId: workspace.userId });
  const found = await messages.listByChat({ chatId, before, limit: limit + 1, hasMaterials, ...window });
  const page = found.slice(0, limit);
  const authorIds = new Set(page.flatMap(({ authorId }) => authorId ?? []));
  const [authors, attached] = await Promise.all([
    directory.findUsers([...authorIds]),
    files.listFiles(
      FileTarget.Message,
      page.map(({ id }) => id),
    ),
  ]);
  return {
    rows: page.map((message) => ({
      message,
      author: authors.find(({ userId }) => userId === message.authorId),
      files: attached.get(message.id) ?? [],
    })),
    nextBefore: found.length > limit ? (page.at(-1)?.position ?? null) : null,
  };
}
