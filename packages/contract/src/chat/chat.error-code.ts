export const ChatErrorCode = {
  NotFound: "CHAT_NOT_FOUND",
  ReadOnly: "CHAT_READ_ONLY",
  MessageIdTaken: "CHAT_MESSAGE_ID_TAKEN",
} as const;
export type ChatErrorCodeType = (typeof ChatErrorCode)[keyof typeof ChatErrorCode];
