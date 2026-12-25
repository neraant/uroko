export const InvitationErrorCode = {
  NotFound: "INVITATION_NOT_FOUND",
  StudentNotFound: "INVITATION_STUDENT_NOT_FOUND",
  Expired: "INVITATION_EXPIRED",
  Closed: "INVITATION_CLOSED",
  TooManyEmails: "INVITATION_TOO_MANY_EMAILS",
  AlreadyConnected: "INVITATION_ALREADY_CONNECTED",
  AnotherCard: "INVITATION_ANOTHER_CARD",
  TooManySignUps: "INVITATION_TOO_MANY_SIGN_UPS",
  StudentAccountRequired: "INVITATION_STUDENT_ACCOUNT_REQUIRED",
} as const;
