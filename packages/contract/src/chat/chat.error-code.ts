export const ChatErrorCode = {
  NotFound: "CHAT_NOT_FOUND",
  MessageIdTaken: "CHAT_MESSAGE_ID_TAKEN",
} as const;
export type ChatErrorCodeType = (typeof ChatErrorCode)[keyof typeof ChatErrorCode];
