export const CallErrorCode = {
  NotFound: "CALL_NOT_FOUND",
  NotOpen: "CALL_NOT_OPEN",
  VideoUnavailable: "CALL_VIDEO_UNAVAILABLE",
} as const;
export type CallErrorCodeType = (typeof CallErrorCode)[keyof typeof CallErrorCode];
