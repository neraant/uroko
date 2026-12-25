import type { MessageAuthorType, MessageDtoType } from "@workspace/contract/chat/chat.schema";
import type { WorkspaceType } from "@workspace/contract/shared/scope.schema";
import type { MessageType } from "#src/module/chat/domain/chat.entity";

export function toMessageDto(
  { id, position, authorId, text, createdAt }: MessageType,
  { workspace, author }: { workspace: WorkspaceType; author: MessageAuthorType | undefined },
): MessageDtoType {
  return { id, position, author: author ?? null, isOwn: authorId === workspace.userId, text, createdAt };
}
