import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { MaterialsDtoType, MessageAuthorType, MessageDtoType } from "@workspace/contract/chat/chat.schema";
import type { FileDtoType } from "@workspace/contract/file/file.schema";
import type { WorkspaceType } from "@workspace/contract/shared/scope.schema";
import type { MessageType } from "#src/module/chat/domain/chat.entity";

export function toMessageAuthor(author: MessageAuthorType | WorkspaceType | undefined): MessageAuthorType | null {
  if (!author) {
    return null;
  }
  if (author.role === UserRole.Admin) {
    return { role: UserRole.Admin };
  }
  return { userId: author.userId, name: author.name, role: author.role };
}

type MessageContextType = {
  workspace: WorkspaceType;
  author: MessageAuthorType | WorkspaceType | undefined;
  files: FileDtoType[];
};

export function toMessageDto(
  { id, position, authorId, text, createdAt }: MessageType,
  { workspace, author, files }: MessageContextType,
): MessageDtoType {
  return {
    id,
    position,
    author: toMessageAuthor(author),
    isOwn: authorId === workspace.userId,
    text,
    files,
    createdAt,
  };
}

export function toMaterialsDto(
  message: MessageType,
  { links, ...context }: MessageContextType & { links: string[] },
): MaterialsDtoType {
  const { id, position, author, isOwn, files, createdAt } = toMessageDto(message, context);
  return { id, position, author, isOwn, files, links, createdAt };
}
