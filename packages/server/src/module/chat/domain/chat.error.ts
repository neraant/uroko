import { ChatErrorCode } from "@workspace/contract/chat/chat.error-code";
import { ConflictError, ForbiddenError, NotFoundError } from "#src/shared/error/app.error";

export const ChatErrors = {
  notFound: () => new NotFoundError(ChatErrorCode.NotFound, "Chat not found"),
  readOnly: () => new ForbiddenError(ChatErrorCode.ReadOnly, "An archived student can only read"),
  messageIdTaken: () => new ConflictError(ChatErrorCode.MessageIdTaken, "Another message already has this ID"),
};
