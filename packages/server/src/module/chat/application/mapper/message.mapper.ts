import type { MessageDtoType } from "@workspace/contract/chat/chat.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { MessageType } from "#src/module/chat/domain/chat.entity";

export function toMessageDto(
  { workspace }: ScopeType,
  { id, position, authorId, text, createdAt }: MessageType,
): MessageDtoType {
  return { id, position, authorId, isOwn: authorId === workspace.userId, text, createdAt };
}
