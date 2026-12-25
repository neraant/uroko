import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { MessageAuthorType, MessageDtoType } from "@workspace/contract/chat/chat.schema";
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

export function toMessageDto(
  { id, position, authorId, text, createdAt }: MessageType,
  { workspace, author }: { workspace: WorkspaceType; author: MessageAuthorType | WorkspaceType | undefined },
): MessageDtoType {
  return {
    id,
    position,
    author: toMessageAuthor(author),
    isOwn: authorId === workspace.userId,
    text,
    createdAt,
  };
}
