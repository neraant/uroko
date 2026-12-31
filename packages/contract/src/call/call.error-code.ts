export const CallErrorCode = {
  NotFound: "CALL_NOT_FOUND",
  NotModerator: "CALL_NOT_MODERATOR",
  NotStudent: "CALL_NOT_STUDENT",
  NotOpen: "CALL_NOT_OPEN",
  ParticipantNotFound: "CALL_PARTICIPANT_NOT_FOUND",
  MaterialNotViewable: "CALL_MATERIAL_NOT_VIEWABLE",
  VideoUnavailable: "CALL_VIDEO_UNAVAILABLE",
} as const;
export type CallErrorCodeType = (typeof CallErrorCode)[keyof typeof CallErrorCode];
