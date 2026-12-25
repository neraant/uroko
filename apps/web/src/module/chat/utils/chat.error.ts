import { type InferClientErrorUnion, isDefinedError } from "@orpc/client";
import type { AppClientType } from "@workspace/contract/app.contract";
import { ChatErrorCode } from "@workspace/contract/chat/chat.error-code";

type ChatClientErrorType = InferClientErrorUnion<AppClientType["chat"]>;

export function isChatNotFound(error: ChatClientErrorType | null): error is ChatClientErrorType & Error {
  return isDefinedError(error) && error.data.code === ChatErrorCode.NotFound;
}
