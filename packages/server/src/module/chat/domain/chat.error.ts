import { ChatErrorCode } from "@workspace/contract/chat/chat.error-code";
import { ConflictError, NotFoundError } from "#src/shared/error/app.error";

export const ChatErrors = {
  notFound: () => new NotFoundError(ChatErrorCode.NotFound, "Chat not found"),
  messageIdTaken: () => new ConflictError(ChatErrorCode.MessageIdTaken, "Another message already has this ID"),
};
